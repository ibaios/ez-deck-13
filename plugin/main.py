import asyncio
import os
import platform
import re
import shlex
import shutil
import signal
import tempfile
import uuid

import decky


class Plugin:
    async def get_platform(self):
        """Where installers run, as the API names it: "<os>-<arch>", e.g. linux-x64.
        DroidDeck reports linux-arm64: its installers run in a Debian arm64 userland."""
        system = platform.system().lower()
        machine = platform.machine().lower()
        arch = {
            "x86_64": "x64", "amd64": "x64",
            "aarch64": "arm64", "arm64": "arm64", "armv8l": "arm64",
        }.get(machine, machine)
        return f"{system}-{arch}"

    async def get_game_install_path(self, steam_id: str):
        """Find the install directory of a Steam game by appId."""
        home = os.path.expanduser("~")
        steam_roots = [
            os.path.join(home, ".steam", "steam"),
            os.path.join(home, ".local", "share", "Steam"),
            os.path.join(home, ".var", "app", "com.valvesoftware.Steam", ".local", "share", "Steam"),
        ]

        for steam_root in steam_roots:
            vdf_path = os.path.join(steam_root, "config", "libraryfolders.vdf")
            if not os.path.exists(vdf_path):
                continue

            library_paths = [os.path.join(steam_root, "steamapps")]
            try:
                with open(vdf_path, "r", encoding="utf-8") as f:
                    content = f.read()
                for match in re.finditer(r'"path"\s+"([^"]+)"', content):
                    lib = os.path.join(match.group(1), "steamapps")
                    if lib not in library_paths:
                        library_paths.append(lib)
            except Exception as e:
                decky.logger.error(f"Error reading VDF: {e}")

            for lib_path in library_paths:
                manifest = os.path.join(lib_path, f"appmanifest_{steam_id}.acf")
                if not os.path.exists(manifest):
                    continue
                try:
                    with open(manifest, "r", encoding="utf-8") as f:
                        content = f.read()
                    m = re.search(r'"installdir"\s+"([^"]+)"', content)
                    if m:
                        return os.path.join(lib_path, "common", m.group(1))
                except Exception as e:
                    decky.logger.error(f"Error reading manifest: {e}")

        return None

    async def save_installer(self, filename: str, content_b64: str):
        """Write base64-encoded file content to a temp directory.
        Returns {"ok": true, "path": "...", "sha256": "<hex>"} or {"ok": false, "error": "..."}."""
        try:
            import base64
            import hashlib
            filename = os.path.basename(filename) or "installer"
            data = base64.b64decode(content_b64)
            tmpdir = tempfile.mkdtemp(prefix="ezdeck13_")
            dest = os.path.join(tmpdir, filename)
            with open(dest, "wb") as f:
                f.write(data)
            os.chmod(dest, 0o755)
            return {"ok": True, "path": dest, "sha256": hashlib.sha256(data).hexdigest()}
        except Exception as e:
            decky.logger.error(f"save_installer failed: {e}")
            return {"ok": False, "error": str(e)}

    @staticmethod
    def _ssl_context():
        import ssl
        # Decky's embedded Python may not find the system CA bundle by itself
        for cafile in ("/etc/ssl/certs/ca-certificates.crt", "/etc/ca-certificates/extracted/tls-ca-bundle.pem"):
            if os.path.exists(cafile):
                return ssl.create_default_context(cafile=cafile)
        # No system bundle: use certifi's (bundled with Decky Loader, which uses it too)
        try:
            import certifi
            return ssl.create_default_context(cafile=certifi.where())
        except Exception as e:
            decky.logger.warning(f"No CA bundle found (system or certifi: {e}); using Python defaults")
        return ssl.create_default_context()

    _DOWNLOAD_ATTEMPTS = 3

    @staticmethod
    def _is_transient(e: Exception) -> bool:
        """Network errors worth retrying. Certificate errors and HTTP 4xx are
        deterministic: retrying them would only delay the error."""
        import http.client
        import socket
        import ssl
        import urllib.error
        if isinstance(e, urllib.error.HTTPError):
            return e.code >= 500 or e.code in (408, 429)
        if isinstance(e, urllib.error.URLError):
            return not isinstance(e.reason, ssl.SSLCertVerificationError)
        return isinstance(e, (TimeoutError, socket.timeout, ConnectionError,
                              http.client.IncompleteRead, http.client.RemoteDisconnected))

    def _download_blocking(self, url: str, dest: str, state: dict) -> None:
        """Download `url` into `dest`, retrying transient network errors.
        Runs in a worker thread."""
        import time
        for attempt in range(1, self._DOWNLOAD_ATTEMPTS + 1):
            try:
                self._download_once(url, dest, state)
                return
            except Exception as e:
                if state.get("cancelled") or attempt == self._DOWNLOAD_ATTEMPTS or not self._is_transient(e):
                    raise
                decky.logger.warning(f"Download attempt {attempt} failed ({type(e).__name__}: {e}); retrying")
                time.sleep(2 * attempt)

    def _download_once(self, url: str, dest: str, state: dict) -> None:
        """Stream `url` into `dest`, hashing as it goes."""
        import hashlib
        import urllib.request
        h = hashlib.sha256()
        state["bytes"] = 0
        state["total"] = None
        req = urllib.request.Request(url, headers={"User-Agent": "ez-deck-13", "Cache-Control": "no-cache"})
        with urllib.request.urlopen(req, timeout=60, context=self._ssl_context()) as resp:
            total = resp.headers.get("Content-Length")
            state["total"] = int(total) if total and total.isdigit() else None
            with open(dest, "wb") as f:
                while True:
                    if state.get("cancelled"):
                        raise RuntimeError("Bertan behera utzita")
                    chunk = resp.read(1 << 16)
                    if not chunk:
                        break
                    f.write(chunk)
                    h.update(chunk)
                    state["bytes"] += len(chunk)
        os.chmod(dest, 0o755)
        state["sha256"] = h.hexdigest()

    async def start_download(self, url: str, filename: str):
        """Download an installer in the background (no size limit, nothing goes
        through the frontend). Poll with get_download_status.
        Returns {"ok": true, "job_id": "..."}."""
        try:
            if not re.match(r"^https?://", url, re.I):
                return {"ok": False, "error": f"URL okerra: {url}"}
            filename = os.path.basename(filename) or "installer"
            dest = os.path.join(tempfile.mkdtemp(prefix="ezdeck13_"), filename)
            job_id = str(uuid.uuid4())[:8]
            state = {"kind": "download", "done": False, "ok": False, "bytes": 0, "total": None,
                     "path": dest, "sha256": None, "error": None, "cancelled": False}
            self._jobs[job_id] = state

            async def run():
                try:
                    await asyncio.to_thread(self._download_blocking, url, dest, state)
                    state["ok"] = True
                    decky.logger.info(f"[dl:{job_id}] {url} -> {dest} ({state['bytes']} B, sha256 {state['sha256']})")
                except Exception as e:
                    state["error"] = f"{type(e).__name__}: {e}"
                    decky.logger.error(f"[dl:{job_id}] {url} failed: {type(e).__name__}: {e}")
                finally:
                    state["done"] = True

            asyncio.create_task(run())
            return {"ok": True, "job_id": job_id}
        except Exception as e:
            decky.logger.error(f"start_download error: {e}")
            return {"ok": False, "error": str(e)}

    async def get_download_status(self, job_id: str):
        state = self._jobs.get(job_id)
        if not state or state.get("kind") != "download":
            return {"ok": False, "error": "Deskarga ez da aurkitu"}
        res = {k: state[k] for k in ("done", "bytes", "total", "path", "sha256", "error")}
        res["ok"] = True
        res["success"] = state["ok"]
        if state["done"]:
            self._jobs.pop(job_id, None)
        return res

    async def cancel_download(self, job_id: str):
        state = self._jobs.pop(job_id, None)
        if state and state.get("kind") == "download":
            state["cancelled"] = True
        return {"ok": True}

    # Variables a GUI program needs to reach the user's graphical session
    _SESSION_VARS = (
        "DISPLAY", "WAYLAND_DISPLAY", "XAUTHORITY", "XDG_RUNTIME_DIR",
        "DBUS_SESSION_BUS_ADDRESS", "XDG_SESSION_TYPE", "PULSE_SERVER",
    )

    def _session_env(self) -> dict:
        """Copy the graphical-session variables from the running Steam client
        (same user), with sensible fallbacks. The Decky backend is a system
        service and has none of them."""
        found: dict = {}
        uid = os.getuid()
        try:
            for pid in os.listdir("/proc"):
                if not pid.isdigit():
                    continue
                try:
                    if os.stat(f"/proc/{pid}").st_uid != uid:
                        continue
                    with open(f"/proc/{pid}/comm") as f:
                        if f.read().strip() != "steam":
                            continue
                    with open(f"/proc/{pid}/environ", "rb") as f:
                        for item in f.read().split(b"\0"):
                            k, _, v = item.decode(errors="replace").partition("=")
                            if k in self._SESSION_VARS and v:
                                found[k] = v
                    if "DISPLAY" in found:
                        break
                except Exception:
                    continue
        except Exception as e:
            decky.logger.error(f"_session_env: {e}")

        runtime = found.get("XDG_RUNTIME_DIR") or f"/run/user/{uid}"
        found.setdefault("XDG_RUNTIME_DIR", runtime)
        found.setdefault("DISPLAY", ":0")
        if os.path.exists(os.path.join(runtime, "bus")):
            found.setdefault("DBUS_SESSION_BUS_ADDRESS", f"unix:path={runtime}/bus")
        return found

    def _base_env(self) -> dict:
        env = os.environ.copy()
        env["PATH"] = "/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin:" + env.get("PATH", "")
        env.pop("LD_PRELOAD", None)
        env.pop("LD_LIBRARY_PATH", None)
        return env

    async def start_command(self, command: str, cwd: str, kind: str = "shell"):
        """Start an installer in the background. Returns {"ok": true, "job_id": "..."}.

        kind="shell": `command` runs through `bash -c`.
        kind="app":   `command` is an executable (relative to cwd) plus optional
                      arguments; it is run directly, inside the user's graphical
                      session so GUI installers can open their window.
        """
        try:
            env = self._base_env()
            preamble: list = []
            if kind == "app":
                argv = shlex.split(command)
                if not argv:
                    return {"ok": False, "error": "Komando hutsa"}
                exe = os.path.abspath(os.path.join(cwd, argv[0]))  # relative to the download dir
                if not os.path.isfile(exe):
                    return {"ok": False, "error": f"Ez da exekutagarria aurkitu: {exe}"}
                os.chmod(exe, os.stat(exe).st_mode | 0o111)
                argv[0] = exe
                session = self._session_env()
                env.update(session)
                preamble.append(
                    ["o", "[ez-deck-13] " + " ".join(f"{k}={v}" for k, v in sorted(session.items())) + "\n"]
                )
                proc = await asyncio.create_subprocess_exec(
                    *argv,
                    cwd=cwd,
                    stdout=asyncio.subprocess.PIPE,
                    stderr=asyncio.subprocess.PIPE,
                    env=env,
                )
            else:
                proc = await asyncio.create_subprocess_exec(
                    "bash", "-c", command,
                    cwd=cwd,
                    stdout=asyncio.subprocess.PIPE,
                    stderr=asyncio.subprocess.PIPE,
                    env=env,
                )
            job_id = str(uuid.uuid4())[:8]
            # output: [stream, line] pairs in arrival order; stream is "o" (stdout) or "e" (stderr)
            job = {"proc": proc, "output": preamble, "done": False, "returncode": None}
            self._jobs[job_id] = job
            asyncio.create_task(self._watch_job(job_id))
            return {"ok": True, "job_id": job_id}
        except Exception as e:
            decky.logger.error(f"start_command error: {e}")
            return {"ok": False, "error": str(e)}

    def _resolve_app(self, command: str, cwd: str):
        """Split an "app" command into argv with an absolute, executable argv[0]."""
        argv = shlex.split(command)
        if not argv:
            raise ValueError("Komando hutsa")
        exe = os.path.abspath(os.path.join(cwd, argv[0]))  # relative to the download dir
        if not os.path.isfile(exe):
            raise ValueError(f"Ez da exekutagarria aurkitu: {exe}")
        os.chmod(exe, os.stat(exe).st_mode | 0o111)
        argv[0] = exe
        return argv

    async def prepare_app(self, exe: str, cwd: str, proton: bool = False):
        """Prepare a GUI installer (the downloaded file `exe`) to be launched
        *by Steam* (as a temporary non-Steam shortcut), so gamescope shows its
        window in Gaming Mode.

        Writes a wrapper script that records pid, output and exit code in a job
        dir; the frontend polls get_job_status as usual. Each output line is
        tagged "o " (stdout) or "e " (stderr) in one output.log, so the two
        streams stay in order.
          proton=False: the wrapper runs `exe` itself; the shortcut targets the wrapper.
          proton=True:  the shortcut targets `exe` with Proton as compat tool, and
                        the wrapper goes in its launch options (`run.sh %command%`),
                        so it runs Steam's whole Proton command line ("$@").
        Returns {"ok": true, "job_id", "script", "start_dir"}."""
        try:
            argv = self._resolve_app(shlex.quote(exe), cwd)
            jobdir = tempfile.mkdtemp(prefix="ezdeck13_job_")
            q = shlex.quote
            d = q(jobdir)
            script = os.path.join(jobdir, "run.sh")
            run_line = '"$@"' if proton else " ".join(q(a) for a in argv)
            with open(script, "w") as f:
                f.write(
                    "#!/bin/bash\n"
                    f"echo $$ > {d}/pid\n"
                    f"cd {q(cwd)} || {{ echo 127 > {d}/exitcode; exit 127; }}\n"
                    # Tag each line with its stream; the pipeline ends only when
                    # both taggers have written everything
                    "tag() { local l; while IFS= read -r l || [[ -n $l ]]; do printf '%s %s\\n' \"$1\" \"$l\"; done; }\n"
                    f"{{ {{ {run_line}; echo $? >{d}/rc; }} 2>&1 1>&3 3>&- | tag e >>{d}/output.log; }} 3>&1 | tag o >>{d}/output.log\n"
                    f"rc=$(cat {d}/rc 2>/dev/null || echo 1)\n"
                    f"echo \"$rc\" > {d}/exitcode.tmp && mv {d}/exitcode.tmp {d}/exitcode\n"
                    "exit $rc\n"
                )
            os.chmod(script, 0o755)
            job_id = str(uuid.uuid4())[:8]
            self._jobs[job_id] = {"kind": "app", "dir": jobdir}
            decky.logger.info(f"[job:{job_id}] app prepared: {argv} proton={proton} (wrapper {script})")
            return {"ok": True, "job_id": job_id, "script": script, "start_dir": cwd}
        except Exception as e:
            decky.logger.error(f"prepare_app error: {e}")
            return {"ok": False, "error": str(e)}

    @staticmethod
    def _read_tagged_tail(path: str, limit: int = 200_000) -> list:
        """The end of an app job's output.log, as [stream, line] pairs."""
        try:
            with open(path, "rb") as f:
                f.seek(0, os.SEEK_END)
                size = f.tell()
                f.seek(max(0, size - limit))
                text = f.read().decode(errors="replace")
        except FileNotFoundError:
            return []
        lines = text.splitlines(keepends=True)
        if size > limit and lines:
            lines.pop(0)  # cut in the middle
        out = []
        for line in lines:
            if line[:2] in ("o ", "e "):
                out.append([line[0], line[2:]])
            else:
                out.append(["o", line])
        return out

    @staticmethod
    def _kill_tree(pid: int) -> None:
        """SIGTERM a process and all its descendants."""
        children: dict = {}
        for p in os.listdir("/proc"):
            if not p.isdigit():
                continue
            try:
                with open(f"/proc/{p}/stat") as f:
                    ppid = int(f.read().rsplit(")", 1)[1].split()[1])
                children.setdefault(ppid, []).append(int(p))
            except Exception:
                continue
        todo, tree = [pid], []
        while todo:
            cur = todo.pop()
            tree.append(cur)
            todo.extend(children.get(cur, []))
        for p in reversed(tree):
            try:
                os.kill(p, signal.SIGTERM)
            except Exception:
                pass

    async def _watch_job(self, job_id: str):
        job = self._jobs.get(job_id)
        if not job:
            return
        proc = job["proc"]

        MAX_LINES = 5000

        lines = job["output"]

        async def read_stream(stream, tag, label):
            while True:
                line = await stream.readline()
                if not line:
                    break
                decoded = line.decode(errors="replace")
                lines.append([tag, decoded])
                if len(lines) > MAX_LINES:
                    del lines[:len(lines) - MAX_LINES]
                decky.logger.info(f"[job:{job_id}:{label}] {decoded.rstrip()}")

        await asyncio.gather(
            read_stream(proc.stdout, "o", "out"),
            read_stream(proc.stderr, "e", "err"),
        )
        await proc.wait()
        job["returncode"] = proc.returncode
        job["done"] = True
        decky.logger.info(f"[job:{job_id}] done, returncode={proc.returncode}")

    async def get_job_status(self, job_id: str):
        """Returns current accumulated output and completion status of a job."""
        job = self._jobs.get(job_id)
        if not job:
            return {"ok": False, "error": "Job not found"}
        if job.get("kind") == "app":
            d = job["dir"]
            rc = None
            try:
                with open(os.path.join(d, "exitcode")) as f:
                    rc = int(f.read().strip() or -1)
            except FileNotFoundError:
                pass
            except ValueError:
                rc = -1
            return {
                "ok": True,
                "done": rc is not None,
                "started": os.path.exists(os.path.join(d, "pid")),
                "returncode": rc,
                "output": self._read_tagged_tail(os.path.join(d, "output.log")),
            }
        return {
            "ok": True,
            "done": job["done"],
            "returncode": job["returncode"],
            "output": list(job["output"]),
        }

    async def cleanup_job(self, job_id: str):
        """Remove a finished job from memory (and its files, for app jobs)."""
        job = self._jobs.pop(job_id, None)
        if job and job.get("kind") == "app":
            shutil.rmtree(job["dir"], ignore_errors=True)
        return {"ok": True}

    async def cancel_job(self, job_id: str):
        """Kill a running job and remove it from memory."""
        job = self._jobs.pop(job_id, None)
        if not job:
            return {"ok": True}
        if job.get("kind") == "download":
            job["cancelled"] = True
            return {"ok": True}
        if job.get("kind") == "app":
            try:
                with open(os.path.join(job["dir"], "pid")) as f:
                    self._kill_tree(int(f.read().strip()))
            except Exception:
                pass
            shutil.rmtree(job["dir"], ignore_errors=True)
            return {"ok": True}
        try:
            job["proc"].kill()
        except Exception:
            pass
        return {"ok": True}

    async def remove_compat_prefix(self, app_id: int):
        """Delete the Proton prefix (steamapps/compatdata/<app_id>) that Steam
        created for a temporary installer shortcut."""
        try:
            app_id = int(app_id) & 0xFFFFFFFF
            # Non-Steam shortcut ids have the high bit set; never touch a real game's prefix
            if app_id < 0x80000000:
                return {"ok": False, "error": f"Ez da lasterbide baten appId-a: {app_id}"}
            home = os.path.expanduser("~")
            roots = [
                os.path.join(home, ".steam", "steam"),
                os.path.join(home, ".local", "share", "Steam"),
                os.path.join(home, ".var", "app", "com.valvesoftware.Steam", ".local", "share", "Steam"),
            ]
            libs = set()
            for root in roots:
                libs.add(os.path.realpath(os.path.join(root, "steamapps")))
                try:
                    with open(os.path.join(root, "config", "libraryfolders.vdf"), encoding="utf-8") as f:
                        for m in re.finditer(r'"path"\s+"([^"]+)"', f.read()):
                            libs.add(os.path.realpath(os.path.join(m.group(1), "steamapps")))
                except Exception:
                    pass
            removed = []
            for lib in libs:
                prefix = os.path.join(lib, "compatdata", str(app_id))
                if os.path.isdir(prefix) and not os.path.islink(prefix):
                    shutil.rmtree(prefix, ignore_errors=True)
                    removed.append(prefix)
            decky.logger.info(f"remove_compat_prefix({app_id}): {removed}")
            return {"ok": True, "removed": removed}
        except Exception as e:
            decky.logger.error(f"remove_compat_prefix error: {e}")
            return {"ok": False, "error": str(e)}

    # --- Plugin self-update (GitHub releases) ---

    _RELEASES_API = "https://api.github.com/repos/ibaios/ez-deck-13/releases?per_page=30"
    _RELEASE_DOWNLOAD_PREFIX = "https://github.com/ibaios/ez-deck-13/releases/download/"
    _UPDATE_DIR_PREFIX = "ezdeck13_update_"

    @staticmethod
    def _parse_version(v: str):
        """"0.3.0", "v0.3.0" or "0.3.0-beta1" -> comparable key, or None.
        A pre-release suffix sorts below the plain version."""
        m = re.fullmatch(r"v?(\d+(?:\.\d+)*)(?:-([0-9A-Za-z.-]+))?", (v or "").strip())
        if not m:
            return None
        core = [int(x) for x in m.group(1).split(".")]
        core += [0] * (3 - len(core))
        pre = m.group(2)
        return (tuple(core), 0 if pre else 1, pre or "")

    def _plugin_identity(self) -> dict:
        """Name and version of the installed plugin, as Decky Loader knows them."""
        name = decky.DECKY_PLUGIN_NAME
        version = decky.DECKY_PLUGIN_VERSION
        plugin_dir = decky.DECKY_PLUGIN_DIR or os.path.dirname(os.path.abspath(__file__))
        import json
        try:
            if not name:
                with open(os.path.join(plugin_dir, "plugin.json"), encoding="utf-8") as f:
                    name = json.load(f).get("name", "")
            if not version:
                with open(os.path.join(plugin_dir, "package.json"), encoding="utf-8") as f:
                    version = json.load(f).get("version", "")
        except Exception as e:
            decky.logger.warning(f"_plugin_identity: {e}")
        return {"name": name or "Ez Deck 13", "version": version or ""}

    async def get_plugin_info(self):
        return {"ok": True, **self._plugin_identity()}

    _LAST_VERSION_FILE = "last_version"

    async def consume_version_change(self, fallback_previous: str = ""):
        """Report once whether the plugin version changed since the last load.

        The last seen version lives in a file that is synced to disk at once:
        localStorage was used before, but Chromium writes it lazily and a
        quick Steam restart could lose it, so the restart prompt came back.
        A Steam restart doesn't restart this backend, so the change is
        "consumed" here: only the first call after an update returns true.
        `fallback_previous` is the version the frontend kept in localStorage,
        used only while the file doesn't exist yet (updates from <= 0.5.0)."""
        current = self._plugin_identity()["version"]
        if not current:
            return {"ok": False, "version": "", "changed": False}
        settings_dir = decky.DECKY_PLUGIN_SETTINGS_DIR
        path = os.path.join(settings_dir, self._LAST_VERSION_FILE)
        previous = None
        try:
            with open(path, encoding="utf-8") as f:
                previous = f.read().strip()
        except FileNotFoundError:
            previous = (fallback_previous or "").strip()
        except Exception as e:
            decky.logger.warning(f"consume_version_change: read failed: {e}")
            previous = (fallback_previous or "").strip()
        if previous != current:
            try:
                os.makedirs(settings_dir, exist_ok=True)
                tmp = path + ".tmp"
                with open(tmp, "w", encoding="utf-8") as f:
                    f.write(current)
                    f.flush()
                    os.fsync(f.fileno())
                os.replace(tmp, path)
            except Exception as e:
                decky.logger.error(f"consume_version_change: write failed: {e}")
        changed = bool(previous) and previous != current
        if changed:
            decky.logger.info(f"Plugin version changed: {previous} -> {current}")
        return {"ok": True, "version": current, "changed": changed}

    def _fetch_releases_blocking(self) -> list:
        import json
        import urllib.request
        req = urllib.request.Request(self._RELEASES_API, headers={
            "User-Agent": "ez-deck-13",
            "Accept": "application/vnd.github+json",
            "X-GitHub-Api-Version": "2022-11-28",
        })
        with urllib.request.urlopen(req, timeout=30, context=self._ssl_context()) as resp:
            return json.loads(resp.read().decode("utf-8"))

    async def check_plugin_update(self):
        """Look for a newer release on GitHub. Pre-releases count (the project
        publishes its versions as such); drafts don't. A release counts only if
        it carries the asset "ez-deck-13-<version>.zip".
        Returns {"ok", "current", "update": null | {"version", "size", "sha256"}}."""
        try:
            current = self._plugin_identity()["version"]
            current_key = self._parse_version(current)
            if current_key is None:
                return {"ok": False, "error": f"Bertsio ezezaguna: '{current}'"}
            releases = await asyncio.to_thread(self._fetch_releases_blocking)
            best = None
            for rel in releases if isinstance(releases, list) else []:
                if rel.get("draft"):
                    continue
                version = (rel.get("tag_name") or "").strip()
                if version[:1] in ("v", "V"):
                    version = version[1:]
                key = self._parse_version(version)
                if key is None or key <= current_key:
                    continue
                asset_name = f"ez-deck-13-{version}.zip"
                asset = next((a for a in rel.get("assets") or [] if a.get("name") == asset_name), None)
                if not asset:
                    continue
                url = asset.get("browser_download_url") or ""
                if not url.startswith(self._RELEASE_DOWNLOAD_PREFIX):
                    continue
                digest = asset.get("digest") or ""
                sha256 = digest[7:].lower() if digest.startswith("sha256:") else None
                if best is None or key > best[0]:
                    best = (key, {"version": version, "url": url, "size": asset.get("size"), "sha256": sha256})
            self._update_candidate = best[1] if best else None
            if best:
                decky.logger.info(f"Plugin update available: {current} -> {best[1]['version']}")
            update = {k: v for k, v in best[1].items() if k != "url"} if best else None
            return {"ok": True, "current": current, "update": update}
        except Exception as e:
            decky.logger.error(f"check_plugin_update failed: {type(e).__name__}: {e}")
            return {"ok": False, "error": f"{type(e).__name__}: {e}"}

    def _verify_update_zip(self, path: str, cand: dict, state: dict) -> None:
        """Make sure the downloaded zip is complete, intact and the expected
        plugin version. Raises ValueError on any mismatch."""
        import json
        import zipfile
        size = os.path.getsize(path)
        if isinstance(cand.get("size"), int) and size != cand["size"]:
            raise ValueError(f"Tamaina okerra: {size} B (espero zen: {cand['size']} B)")
        if cand.get("sha256") and state.get("sha256") != cand["sha256"]:
            raise ValueError(f"SHA-256 okerra: {state.get('sha256')} (espero zen: {cand['sha256']})")
        if not zipfile.is_zipfile(path):
            raise ValueError("Deskargatutako fitxategia ez da ZIP bat")
        with zipfile.ZipFile(path) as z:
            bad = z.testzip()
            if bad:
                raise ValueError(f"ZIPa hondatuta dago: {bad}")
            names = z.namelist()
            tops = {n.split("/", 1)[0] for n in names}
            if len(tops) != 1:
                raise ValueError(f"ZIPak karpeta bakarra izan behar du, eta hauek ditu: {sorted(tops)}")
            top = tops.pop()
            for required in ("plugin.json", "package.json", "main.py", "dist/index.js"):
                if f"{top}/{required}" not in names:
                    raise ValueError(f"ZIPean ez dago {required}")
            plugin_json = json.loads(z.read(f"{top}/plugin.json").decode("utf-8"))
            package_json = json.loads(z.read(f"{top}/package.json").decode("utf-8"))
        expected_name = self._plugin_identity()["name"]
        if plugin_json.get("name") != expected_name:
            raise ValueError(f"Plugin okerra: '{plugin_json.get('name')}' (espero zen: '{expected_name}')")
        if package_json.get("version") != cand["version"]:
            raise ValueError(f"Bertsio okerra ZIPean: {package_json.get('version')} (espero zen: {cand['version']})")

    async def download_plugin_update(self, version: str):
        """Download and verify the release found by the last check_plugin_update.
        Returns {"ok": true, "path", "sha256", "name", "version"}; the frontend
        hands `path` to Decky Loader's installer."""
        cand = getattr(self, "_update_candidate", None)
        if not cand or cand["version"] != version:
            return {"ok": False, "error": "Ez dago bertsio horren eguneratzerik: egiaztatu berriro"}
        tmpdir = tempfile.mkdtemp(prefix=self._UPDATE_DIR_PREFIX)
        dest = os.path.join(tmpdir, f"ez-deck-13-{version}.zip")
        state = {"cancelled": False}
        try:
            await asyncio.to_thread(self._download_blocking, cand["url"], dest, state)
            await asyncio.to_thread(self._verify_update_zip, dest, cand, state)
            os.chmod(tmpdir, 0o755)  # Decky Loader (another user) reads the zip
            os.chmod(dest, 0o644)
            decky.logger.info(f"Plugin update {version} downloaded and verified: {dest} (sha256 {state['sha256']})")
            return {"ok": True, "path": dest, "sha256": state["sha256"],
                    "name": self._plugin_identity()["name"], "version": version}
        except Exception as e:
            shutil.rmtree(tmpdir, ignore_errors=True)
            decky.logger.error(f"download_plugin_update({version}) failed: {type(e).__name__}: {e}")
            return {"ok": False, "error": f"{type(e).__name__}: {e}" if not isinstance(e, ValueError) else str(e)}

    def _remove_stale_updates(self) -> None:
        """Remove update zips left by a previous run (the update itself restarts us)."""
        tmp = tempfile.gettempdir()
        try:
            for entry in os.listdir(tmp):
                p = os.path.join(tmp, entry)
                if entry.startswith(self._UPDATE_DIR_PREFIX) and os.path.isdir(p) and not os.path.islink(p) \
                        and os.stat(p).st_uid == os.getuid():
                    shutil.rmtree(p, ignore_errors=True)
        except Exception as e:
            decky.logger.warning(f"_remove_stale_updates: {e}")

    # --- Unifideck integration ---
    # Unifideck (another Decky plugin) adds Epic, GOG, itch.io… games to Steam
    # as non-Steam shortcuts. What we read, all of it files other programs rely on:
    #  - Steam's shortcuts.vdf: Unifideck tags its shortcuts "Unifideck", and
    #    their launch options carry a "store:game_id" token (documented by
    #    Unifideck as the part users must never remove).
    #  - Unifideck's games.map: one "store:game_id=exe\tworkdir\tappid" line per
    #    installed game (its launcher reads it to start the game).
    # Every store's game_id is the one our API keeps in storeIds; for Epic
    # that is Legendary's app_name (Unifideck runs Epic through Legendary).

    _UNIFIDECK_TAG = "Unifideck"
    # Unifideck's store names -> our API's storeIds keys
    _UNIFIDECK_STORES = {"gog": "gog", "epic": "epic", "itch": "itchio"}

    def _user_home(self) -> str:
        return getattr(decky, "DECKY_USER_HOME", "") or os.path.expanduser("~")

    def _unifideck_present(self) -> bool:
        """Is the Unifideck plugin installed in Decky Loader?"""
        import json
        dirs = []
        decky_home = getattr(decky, "DECKY_HOME", "")
        if decky_home:
            dirs.append(os.path.join(decky_home, "plugins"))
        if decky.DECKY_PLUGIN_DIR:
            dirs.append(os.path.dirname(decky.DECKY_PLUGIN_DIR))
        dirs.append(os.path.join(self._user_home(), "homebrew", "plugins"))
        for plugins_dir in dict.fromkeys(dirs):
            try:
                entries = os.listdir(plugins_dir)
            except OSError:
                continue
            for entry in entries:
                try:
                    with open(os.path.join(plugins_dir, entry, "plugin.json"), encoding="utf-8") as f:
                        if str(json.load(f).get("name", "")).strip().lower() == "unifideck":
                            return True
                except Exception:
                    continue
        return False

    @staticmethod
    def _parse_binary_vdf(data: bytes) -> dict:
        """Parse Steam's binary KeyValues (shortcuts.vdf)."""
        import struct
        pos = 0

        def cstr() -> str:
            nonlocal pos
            end = data.index(b"\x00", pos)
            s = data[pos:end].decode("utf-8", errors="replace")
            pos = end + 1
            return s

        def parse_map() -> dict:
            nonlocal pos
            out: dict = {}
            while pos < len(data):
                t = data[pos]
                pos += 1
                if t == 0x08:
                    return out
                key = cstr()
                if t == 0x00:
                    out[key] = parse_map()
                elif t == 0x01:
                    out[key] = cstr()
                elif t == 0x02:
                    out[key] = struct.unpack_from("<i", data, pos)[0]
                    pos += 4
                elif t == 0x03:
                    out[key] = struct.unpack_from("<f", data, pos)[0]
                    pos += 4
                elif t in (0x07, 0x0A):
                    out[key] = struct.unpack_from("<Q" if t == 0x07 else "<q", data, pos)[0]
                    pos += 8
                else:
                    raise ValueError(f"shortcuts.vdf: mota ezezaguna 0x{t:02x} ({pos - 1}. bytean)")
            return out

        return parse_map()

    def _steam_roots(self) -> list:
        home = self._user_home()
        roots = []
        for p in (
            os.path.join(home, ".steam", "steam"),
            os.path.join(home, ".local", "share", "Steam"),
            os.path.join(home, ".var", "app", "com.valvesoftware.Steam", ".local", "share", "Steam"),
        ):
            real = os.path.realpath(p)
            if os.path.isdir(real) and real not in roots:
                roots.append(real)
        return roots

    def _shortcut_files(self) -> list:
        files = []
        for root in self._steam_roots():
            userdata = os.path.join(root, "userdata")
            try:
                users = os.listdir(userdata)
            except OSError:
                continue
            for user in users:
                path = os.path.join(userdata, user, "config", "shortcuts.vdf")
                if os.path.isfile(path):
                    files.append(path)
        return files

    def _read_shortcuts(self, vdfs: list, who: str) -> list:
        """Blocking: every entry of these shortcuts.vdf files. An unreadable
        file (e.g. another Steam user's) is skipped, unless all of them are."""
        out = []
        errors = []
        for path in vdfs:
            try:
                with open(path, "rb") as f:
                    root = self._parse_binary_vdf(f.read())
            except Exception as e:
                decky.logger.warning(f"{who}: cannot read {path}: {type(e).__name__}: {e}")
                errors.append(f"{path}: {type(e).__name__}: {e}")
                continue
            entries = root.get("shortcuts") or {}
            if isinstance(entries, dict):
                out.extend(e for e in entries.values() if isinstance(e, dict))
        if errors and len(errors) == len(vdfs):
            raise ValueError("; ".join(errors))
        return out

    @staticmethod
    def _file_stamps(paths: list) -> tuple:
        """Changes when any of the files does (or appears, or disappears)."""
        def stamp(p):
            try:
                st = os.stat(p)
                return (p, st.st_mtime_ns, st.st_size)
            except OSError:
                return (p, None, None)
        return tuple(stamp(p) for p in paths)

    def _unifideck_games_map_path(self) -> str:
        """games.map, honouring Unifideck's own `paths.games_map` setting."""
        import json
        home = self._user_home()
        default = os.path.join(home, ".local", "share", "unifideck", "games.map")
        try:
            with open(os.path.join(home, ".config", "unifideck", "config.json"), encoding="utf-8") as f:
                raw = (json.load(f).get("paths") or {}).get("games_map")
            if isinstance(raw, str) and raw.strip():
                p = raw.strip()
                if p.startswith("~"):
                    p = home + p[1:]  # the backend's own ~ may not be the user's
                return os.path.expandvars(p)
        except Exception:
            pass
        return default

    @staticmethod
    def _parse_games_map(content: str) -> dict:
        """{"store:game_id": install dir} for each installed game."""
        out = {}
        for line in content.splitlines():
            line = line.strip()
            if not line or line.startswith("#") or "=" not in line:
                continue
            key, value = line.split("=", 1)
            parts = value.split("\t")
            exe = parts[0].strip()
            work_dir = parts[1].strip() if len(parts) > 1 else ""
            if exe == "xcloud":  # streamed, nothing on disk
                continue
            out[key.strip()] = work_dir or (os.path.dirname(exe) if exe else "")
        return out

    @staticmethod
    def _unifideck_token(entry: dict, store_hint: str):
        """The (store, game_id) token in a shortcut's launch options."""
        options = str(entry.get("LaunchOptions") or entry.get("launchoptions") or "")
        try:
            tokens = shlex.split(options)
        except ValueError:
            tokens = options.split()
        for tok in tokens:
            m = re.fullmatch(r"([a-z][a-z0-9_-]*):([^\s=]+)", tok)
            if not m or "//" in tok:
                continue
            if store_hint and m.group(1) != store_hint:
                continue
            return m.group(1), m.group(2)
        return None

    def _read_unifideck_library(self) -> dict:
        """Blocking: build the list of Unifideck games (cached by file mtimes)."""
        vdfs = self._shortcut_files()
        games_map = self._unifideck_games_map_path()

        key = self._file_stamps(vdfs + [games_map])
        cached = self._unifideck_cache
        if cached and cached["key"] == key:
            return cached["result"]

        installed = {}
        try:
            with open(games_map, encoding="utf-8", errors="replace") as f:
                installed = self._parse_games_map(f.read())
        except FileNotFoundError:
            pass

        games: dict = {}
        shortcuts = 0
        for entry in self._read_shortcuts(vdfs, "Unifideck"):
            tags = entry.get("tags") or {}
            tag_values = [str(v) for v in tags.values()] if isinstance(tags, dict) else []
            exe = str(entry.get("Exe") or entry.get("exe") or "")
            if self._UNIFIDECK_TAG not in tag_values and "unifideck" not in exe.lower():
                continue
            appid = entry.get("appid")
            if not isinstance(appid, int) or appid == 0:
                continue
            hint = tag_values[1] if len(tag_values) > 1 and tag_values[0] == self._UNIFIDECK_TAG else ""
            token = self._unifideck_token(entry, hint) or (self._unifideck_token(entry, "") if hint else None)
            if not token:
                continue  # e.g. Unifideck's own sign-in shortcuts
            shortcuts += 1
            uf_store, uf_id = token
            store = self._UNIFIDECK_STORES.get(uf_store)
            if not store:
                continue  # a store our API doesn't know (Amazon, Ubisoft…)
            app_id = str(appid & 0xFFFFFFFF)  # the Steam UI shows shortcut ids unsigned
            path_key = f"{uf_store}:{uf_id}"
            games[app_id] = {
                "appId": app_id,
                "store": store,
                "storeGameId": str(uf_id),
                "title": str(entry.get("AppName") or entry.get("appname") or ""),
                "installed": path_key in installed,
                "installPath": installed.get(path_key) or None,
            }

        result = {"ok": True, "present": True, "shortcuts": shortcuts, "games": list(games.values())}
        self._unifideck_cache = {"key": key, "result": result}
        return result

    async def get_unifideck_library(self):
        """Unifideck games that our API can know: their shortcut app id, store
        and store id (as our API writes them), and whether they're installed.
        Returns {"ok", "present", "shortcuts", "games": [...]} or {"ok": false, "error"}."""
        try:
            if not self._unifideck_present():
                return {"ok": True, "present": False, "shortcuts": 0, "games": []}
            return await asyncio.to_thread(self._read_unifideck_library)
        except Exception as e:
            decky.logger.error(f"get_unifideck_library failed: {type(e).__name__}: {e}")
            return {"ok": False, "error": f"{type(e).__name__}: {e}"}

    # --- Heroic integration ---
    # Heroic Games Launcher installs Epic, GOG and (since its 3.0) itch.io
    # games, and can add the installed ones to Steam as non-Steam shortcuts.
    # What we read, without calling Heroic:
    #  - Steam's shortcuts.vdf: Heroic's shortcuts launch a "heroic://launch"
    #    URL with the game's app name and "runner" (store), or a wrapper
    #    "<runner>-<app name>.desktop" file it writes when Steam is running.
    #  - Heroic's JSON files (_read_heroic_dir): the games installed, where, and
    #    the whole library of each store.
    # App names are the ids our API keeps in storeIds; itch.io's have a prefix.

    # Heroic's runners -> our API's storeIds keys
    _HEROIC_RUNNERS = {"legendary": "epic", "gog": "gog", "itchio": "itchio"}
    _HEROIC_FLATPAK = "com.heroicgameslauncher.hgl"
    # Heroic's files, inside its config folder
    _HEROIC_FILES = {
        "epic_installed": ("legendaryConfig", "legendary", "installed.json"),
        "epic_library": ("store_cache", "legendary_library.json"),
        "gog_installed": ("gog_store", "installed.json"),
        "gog_library": ("store_cache", "gog_library.json"),
        "itchio_library": ("store_cache", "itchio_library.json"),
    }

    def _heroic_dirs(self) -> list:
        """[(is it the Flatpak's?, config folder)] of each Heroic used here."""
        home = self._user_home()
        candidates = (
            (True, os.path.join(home, ".var", "app", self._HEROIC_FLATPAK, "config", "heroic")),
            (False, os.path.join(home, ".config", "heroic")),
        )
        return [(flatpak, d) for flatpak, d in candidates
                if os.path.isfile(os.path.join(d, "config.json")) or os.path.isdir(os.path.join(d, "store_cache"))]

    def _read_heroic_json(self, path: str):
        """(content, is it current?) of one of Heroic's JSON objects; {} if the
        file doesn't exist. Heroic may be writing it right now: a broken file
        must never pass for "no games" (the frontend would forget what is
        installed), so its last good content is used, or this raises."""
        import json
        import time
        for attempt in range(2):
            try:
                with open(path, encoding="utf-8") as f:
                    data = json.load(f)
                if not isinstance(data, dict):
                    raise ValueError("ez da JSON objektu bat")
                self._heroic_last_good[path] = data
                return data, True
            except FileNotFoundError:
                self._heroic_last_good.pop(path, None)
                return {}, True
            except (OSError, ValueError) as e:
                if attempt == 0:
                    time.sleep(0.3)
                    continue
                if path in self._heroic_last_good:
                    decky.logger.warning(f"Heroic: cannot read {path}, using its last content: {type(e).__name__}: {e}")
                    return self._heroic_last_good[path], False
                raise ValueError(f"{path}: {type(e).__name__}: {e}") from e

    def _read_heroic_dir(self, config_dir: str):
        """(installed, owned, current?) of a Heroic config folder: installed is
        {(store, id): install folder}, owned a set of (store, id)."""
        data = {}
        current = True
        for name, parts in self._HEROIC_FILES.items():
            data[name], ok = self._read_heroic_json(os.path.join(config_dir, *parts))
            current = current and ok

        def items(name: str, key: str) -> list:
            value = data[name].get(key)
            return [g for g in value if isinstance(g, dict)] if isinstance(value, list) else []

        installed: dict = {}
        owned = set()
        for app_name, g in data["epic_installed"].items():
            if isinstance(g, dict) and not g.get("is_dlc"):
                installed[("epic", str(app_name))] = str(g.get("install_path") or "")
        for g in items("gog_installed", "installed"):
            if g.get("appName") and not g.get("is_dlc"):
                installed[("gog", str(g["appName"]))] = str(g.get("install_path") or "")
        for store, name, key in (("epic", "epic_library", "library"), ("gog", "gog_library", "games")):
            owned.update((store, str(g["app_name"])) for g in items(name, key) if g.get("app_name"))
        for g in items("itchio_library", "library"):
            game = ("itchio", self._heroic_game_id("itchio", str(g.get("app_name") or "")))
            if not game[1]:
                continue
            if g.get("is_installed"):
                info = g.get("install")
                installed[game] = str(info.get("install_path") or "") if isinstance(info, dict) else ""
            # "unowned": only in the user's itch.io collection, not bought
            if g.get("is_installed") or g.get("itchio_status") != "unowned":
                owned.add(game)
        owned.update(installed)
        return installed, owned, current

    @staticmethod
    def _heroic_game_id(store: str, app_name: str) -> str:
        """The game's id as our API writes it."""
        return re.sub(r"^itchio-", "", app_name) if store == "itchio" else app_name

    @classmethod
    def _heroic_token(cls, entry: dict):
        """(runner, app name) a shortcut launches through Heroic; runner is ""
        in the oldest URLs. None if it isn't a Heroic shortcut."""
        from urllib.parse import parse_qs, unquote, urlsplit
        values = {str(k).lower(): v for k, v in entry.items()}
        text = "\n".join(str(values.get(k) or "") for k in ("exe", "shortcutpath", "launchoptions"))
        m = re.search(r"heroic://launch[^\s\"']*", text)
        if m:
            url = urlsplit(m.group(0))
            path = [unquote(p) for p in url.path.split("/") if p]
            if path:  # heroic://launch/<app name>, heroic://launch/<runner>/<app name>
                return (path[-2] if len(path) > 1 else ""), path[-1]
            query = parse_qs(url.query)
            app_name = query.get("appName", [""])[0]
            return (query.get("runner", [""])[0], app_name) if app_name else None
        runners = "|".join(cls._HEROIC_RUNNERS)
        m = re.search(rf"/heroic-steam-shortcuts/({runners})-([^/\n]+?)\.desktop", text)
        return (m.group(1), m.group(2)) if m else None

    def _read_heroic_library(self, dirs: list) -> dict:
        """Blocking: build the list of Heroic games (cached by file mtimes)."""
        vdfs = self._shortcut_files()
        files = [os.path.join(d, *parts) for _, d in dirs for parts in self._HEROIC_FILES.values()]
        key = self._file_stamps(vdfs + files)
        cached = self._heroic_cache
        if cached and cached["key"] == key:
            return cached["result"]

        heroics = []  # (flatpak?, installed games)
        owned = set()
        current = True
        for flatpak, config_dir in dirs:
            installed, dir_owned, ok = self._read_heroic_dir(config_dir)
            heroics.append((flatpak, installed))
            owned |= dir_owned
            current = current and ok
        all_installed = {game for _, installed in heroics for game in installed}

        games: dict = {}
        for entry in self._read_shortcuts(vdfs, "Heroic"):
            token = self._heroic_token(entry)
            app_id = self._shortcut_app_id(entry)
            if not token or not app_id:
                continue
            runner, app_name = token
            if runner:
                store = self._HEROIC_RUNNERS.get(runner)
            else:  # old URL without the store: look for the game in all of them
                store = next((s for s in self._HEROIC_RUNNERS.values()
                              if (s, self._heroic_game_id(s, app_name)) in owned), None)
            if not store:
                continue  # Amazon, a game added by hand…
            game = (store, self._heroic_game_id(store, app_name))
            # Two Heroics (Flatpak and not): the one the shortcut starts goes first
            is_flatpak = any(self._HEROIC_FLATPAK in str(v) for v in entry.values())
            path = next((installed[game] for _, installed in sorted(heroics, key=lambda h: h[0] != is_flatpak)
                         if game in installed), None)
            games[app_id] = {
                "appId": app_id,
                "store": store,
                "storeGameId": game[1],
                "title": str(entry.get("AppName") or entry.get("appname") or ""),
                "installed": path is not None,
                "installPath": path or None,
            }

        has_itchio = any(os.path.isfile(os.path.join(d, *self._HEROIC_FILES["itchio_library"])) for _, d in dirs)
        result = {
            "ok": True, "present": True, "shortcuts": len(games), "games": list(games.values()),
            "stores": ["gog", "epic"] + (["itchio"] if has_itchio else []),
            "library": [{"store": store, "storeGameId": game_id, "installed": (store, game_id) in all_installed}
                        for store, game_id in sorted(owned)],
        }
        # Something couldn't be read now: try again next time
        self._heroic_cache = {"key": key, "result": result} if current else None
        return result

    async def get_store_game_dir(self, store: str, install_path: str):
        """The folder with the game's files ($(gamedir)) of a Unifideck or
        Heroic game. GOG's Linux builds keep them in a "game" subfolder, next
        to the "start.sh" that launches the game; its Windows builds have them
        directly in the install folder, as the other stores' games do."""
        if store == "gog":
            game_dir = os.path.join(install_path, "game")
            if os.path.isfile(os.path.join(install_path, "start.sh")) and os.path.isdir(game_dir):
                return game_dir
        return install_path

    async def get_heroic_library(self):
        """Heroic's games: those with a Steam shortcut in "games" (as
        get_unifideck_library gives them), and every game owned or installed in
        "library", as {"store", "storeGameId", "installed"}. "stores" are the
        stores this Heroic can have games from.
        Returns {"ok", "present", "shortcuts", "stores", "games", "library"} or
        {"ok": false, "error"}."""
        try:
            dirs = self._heroic_dirs()
            if not dirs:
                return {"ok": True, "present": False, "shortcuts": 0, "stores": [], "games": [], "library": []}
            return await asyncio.to_thread(self._read_heroic_library, dirs)
        except Exception as e:
            decky.logger.error(f"get_heroic_library failed: {type(e).__name__}: {e}")
            return {"ok": False, "error": f"{type(e).__name__}: {e}"}

    # --- EmuDeck integration ---
    # EmuDeck runs console games (ROMs) in emulators. Its Steam ROM Manager
    # (SRM) adds each ROM to Steam as a non-Steam shortcut, whose launch line
    # (Exe + LaunchOptions in shortcuts.vdf) carries the ROM file's full path,
    # always inside EmuDeck's "<Emulation>/roms/<system folder>/". The ROM may
    # be packed in a .zip or .7z with one ROM inside. A ROM is recognised by
    # the hashes of the ROM itself (No-Intro dumps), so the frontend gets each
    # shortcut's app id, ROM path, CRC32 and SHA-1, and which emulator runs it.
    #
    # Translations are IPS/BPS patches, applied in one of two ways:
    #  - soft: the patch goes next to the ROM (or its archive) with the same
    #    name, and RetroArch applies it when loading. The ROM is not touched.
    #  - hard: the ROM (inside its archive, if packed) is patched, after
    #    keeping the original as "<ROM file>.ez13-orig".
    # Uninstalling deletes the soft patch, or restores the original.
    #
    # N64 ROMs come in three byte orders (z64, v64, n64; see _N64_MAGIC). A
    # ROM is identified by its CRC32 in z64 order, whatever its order. A patch
    # says which order it was made from: if the ROM is in another order, it is
    # converted to it, patched and converted back (always hard-patched).

    # Our system key -> (EmuDeck/ES-DE ROM folders, ROM file extensions).
    # Keep the keys in step with $ROM_SYSTEMS in api/admin/jokoak.php.
    _ROM_SYSTEMS = {
        "nes": (("nes", "famicom"), (".nes",)),
        "snes": (("snes", "sfc", "snesna"), (".sfc", ".smc")),
        "gb": (("gb",), (".gb",)),
        "gbc": (("gbc",), (".gbc",)),
        "gba": (("gba",), (".gba",)),
        "mastersystem": (("mastersystem",), (".sms", ".bin")),
        # Some Game Gear cartridges run in Master System mode: No-Intro names them .sms
        "gamegear": (("gamegear",), (".gg", ".sms", ".bin")),
        "megadrive": (("genesis", "megadrive"), (".md", ".gen", ".bin", ".smd")),
        "n64": (("n64",), (".z64", ".n64", ".v64")),
        "nds": (("nds",), (".nds",)),
    }
    _ROM_ARCHIVES = (".zip", ".7z")
    _ROM_MAX_SIZE = 1 << 30  # biggest cartridge dumps are 512 MiB (NDS)
    _ROM_HASH_CACHE = "rom-hashes.json"
    _ROM_BACKUP_SUFFIX = ".ez13-orig"
    _SOFTPATCH_EXTS = (".ips", ".bps", ".ups")
    # N64 byte orders: the first 4 bytes of every N64 ROM, as each order stores them
    _N64_MAGIC = {
        b"\x80\x37\x12\x40": "z64",  # big-endian (the console's; No-Intro's)
        b"\x37\x80\x40\x12": "v64",  # byte-swapped (16-bit words)
        b"\x40\x12\x37\x80": "n64",  # little-endian (32-bit words)
    }
    # RetroArch cores that load the ROM into memory, so RetroArch can apply a
    # patch placed next to it (soft-patching). Others get the ROM patched.
    # Tested: snes9x (also with a .7z ROM). Check the rest on a Deck.
    # mupen64plus_next, melonds, melondsds: need_fullpath=false in their source.
    # Genesis Plus GX / PicoDrive may also qualify (content override): untested.
    _SOFTPATCH_CORES = {
        "snes9x", "snes9x2010", "snes9x2005", "snes9x2005_plus", "snes9x2002",
        "bsnes", "bsnes_hd_beta", "mesen-s", "mesen", "nestopia", "quicknes", "fceumm",
        "gambatte", "sameboy", "gearboy", "tgbdual", "mgba", "vba_next", "vbam", "gpsp",
        "mupen64plus_next", "melonds", "melondsds",
    }
    # 7-Zip (official static build), downloaded only when a .7z ROM needs it
    _SEVENZIP = {
        "x64": ("https://github.com/ip7z/7zip/releases/download/26.06/7z2606-linux-x64.tar.xz",
                "2b539cf067b2ad48e1baa5093dbaa8818b73542d1222a0ffde9dc5f2922ea62e"),
        "arm64": ("https://github.com/ip7z/7zip/releases/download/26.06/7z2606-linux-arm64.tar.xz",
                  "edcc408aacce77da5223728f2eceb5e9f6dc713b8a9df934ad21e2a7f7560627"),
    }

    def _emudeck_present(self) -> bool:
        home = self._user_home()
        return os.path.isdir(os.path.join(home, ".config", "EmuDeck")) or \
            os.path.isfile(os.path.join(home, "emudeck", "settings.sh"))

    def _rom_system(self, path: str):
        """The system of a ROM path ("…/roms/snes/Game.sfc", "…/roms/snes/x/Game.7z"
        -> "snes"), or None. Archives are accepted in every system's folder."""
        parts = path.split("/")
        ext = os.path.splitext(path)[1].lower()
        # The last "roms" folder of the path, followed by the system's folder
        for i in range(len(parts) - 3, -1, -1):
            if parts[i].lower() != "roms":
                continue
            folder = parts[i + 1].lower()
            for system, (folders, exts) in self._ROM_SYSTEMS.items():
                if folder in folders and (ext in exts or ext in self._ROM_ARCHIVES):
                    return system
            return None
        return None

    @staticmethod
    def _archive_kind(path: str) -> str:
        ext = os.path.splitext(path)[1].lower()
        return ext[1:] if ext in (".zip", ".7z") else ""

    def _launch_tokens(self, entry: dict) -> list:
        """A shortcut's launch line (Exe + LaunchOptions) as tokens, quotes removed."""
        home = self._user_home()
        exe = str(entry.get("Exe") or entry.get("exe") or "")
        options = str(entry.get("LaunchOptions") or entry.get("launchoptions") or "")
        out = []
        for text in (exe, options):
            try:
                tokens = shlex.split(text)
            except ValueError:
                tokens = text.split()
            for tok in tokens:
                # SRM may quote the path twice ("'/…/Game.sfc'"): drop one more layer
                tok = tok.strip()
                if len(tok) >= 2 and tok[0] == tok[-1] and tok[0] in "'\"":
                    tok = tok[1:-1]
                if tok.startswith("~/"):
                    tok = home + tok[1:]
                out.append(tok.replace("${HOME}", home).replace("$HOME", home))
        return out

    def _rom_in_launch(self, tokens: list):
        """(system, path) of the ROM a shortcut launches, or None."""
        for tok in tokens:
            if not tok.startswith("/") or "roms" not in tok.lower():
                continue
            system = self._rom_system(tok)
            if system and os.path.isfile(tok):
                return system, tok
        return None

    def _emulator_of(self, tokens: list) -> dict:
        """Which emulator a shortcut runs: {"emulator": "retroarch"|"", "core": "snes9x"|"",
        "softpatch": RetroArch can apply a patch placed next to the ROM}."""
        retroarch = any("retroarch" in os.path.basename(t).lower() for t in tokens)
        core = ""
        for i, t in enumerate(tokens):
            value = None
            if t in ("-L", "--libretro") and i + 1 < len(tokens):
                value = tokens[i + 1]
            elif t.startswith("--libretro="):
                value = t.split("=", 1)[1]
            if value:
                core = re.sub(r"(_libretro)?(_android)?\.(so|dll|dylib)$", "", os.path.basename(value))
                break
        no_patch = any(t in ("--no-patch", "--no-patches") for t in tokens)
        return {
            "emulator": "retroarch" if retroarch else "",
            "core": core,
            "softpatch": retroarch and not no_patch and core in self._SOFTPATCH_CORES,
        }

    @staticmethod
    def _shortcut_app_id(entry: dict):
        """A shortcut's app id as the Steam UI shows it (unsigned), or None."""
        appid = entry.get("appid")
        if isinstance(appid, int) and appid != 0:
            return str(appid & 0xFFFFFFFF)
        # Old shortcuts.vdf without "appid": Steam derives it from exe + name
        import zlib
        exe = str(entry.get("Exe") or entry.get("exe") or "")
        name = str(entry.get("AppName") or entry.get("appname") or "")
        if not exe:
            return None
        return str(zlib.crc32((exe + name).encode("utf-8")) | 0x80000000)

    def _plugin_data_dir(self) -> str:
        return getattr(decky, "DECKY_PLUGIN_RUNTIME_DIR", "") or getattr(decky, "DECKY_PLUGIN_SETTINGS_DIR", "")

    def _rom_hash_cache_path(self) -> str:
        base = getattr(decky, "DECKY_PLUGIN_SETTINGS_DIR", "") or getattr(decky, "DECKY_PLUGIN_RUNTIME_DIR", "")
        return os.path.join(base, self._ROM_HASH_CACHE) if base else ""

    def _load_rom_hash_cache(self) -> dict:
        if self._rom_hashes is not None:
            return self._rom_hashes
        import json
        self._rom_hashes = {}
        path = self._rom_hash_cache_path()
        try:
            with open(path, encoding="utf-8") as f:
                data = json.load(f)
            if isinstance(data, dict):
                self._rom_hashes = {k: v for k, v in data.items() if isinstance(v, dict)}
        except Exception:
            pass
        return self._rom_hashes

    def _save_rom_hash_cache(self) -> None:
        import json
        path = self._rom_hash_cache_path()
        if not path:
            return
        try:
            os.makedirs(os.path.dirname(path), exist_ok=True)
            tmp = path + ".tmp"
            with open(tmp, "w", encoding="utf-8") as f:
                json.dump(self._rom_hashes or {}, f)
            os.replace(tmp, path)
        except Exception as e:
            decky.logger.warning(f"EmuDeck: cannot save ROM hashes: {e}")

    # --- 7-Zip ---

    def _sevenzip_path(self) -> str:
        base = self._plugin_data_dir()
        return os.path.join(base, "bin", "7zzs") if base else ""

    def _ensure_sevenzip(self) -> str:
        """The 7-Zip program, downloaded (and checked) the first time it's needed."""
        import hashlib
        import tarfile
        import urllib.request
        path = self._sevenzip_path()
        if not path:
            raise RuntimeError("Ez dago pluginaren datu-karpetarik 7-Zip gordetzeko")
        if os.path.isfile(path) and os.access(path, os.X_OK):
            return path
        machine = platform.machine().lower()
        arch = {"x86_64": "x64", "amd64": "x64", "aarch64": "arm64", "arm64": "arm64"}.get(machine)
        if arch not in self._SEVENZIP:
            raise RuntimeError(f"Ez dago 7-Zip-ik {machine} arkitekturarako")
        url, expected = self._SEVENZIP[arch]
        decky.logger.info(f"EmuDeck: downloading 7-Zip ({url})")
        req = urllib.request.Request(url, headers={"User-Agent": "ez-deck-13"})
        with urllib.request.urlopen(req, timeout=60, context=self._ssl_context()) as resp:
            data = resp.read(64 << 20)
        actual = hashlib.sha256(data).hexdigest()
        if actual != expected:
            raise RuntimeError(f"7-Zip-en checksum-a ez dator bat ({actual})")
        import io
        with tarfile.open(fileobj=io.BytesIO(data), mode="r:xz") as tar:
            member = tar.getmember("7zzs")
            binary = tar.extractfile(member).read()
        os.makedirs(os.path.dirname(path), exist_ok=True)
        tmp = path + ".tmp"
        with open(tmp, "wb") as f:
            f.write(binary)
        os.chmod(tmp, 0o755)
        os.replace(tmp, path)
        return path

    def _sevenzip(self, args: list, cwd: str = None, timeout: int = 600) -> bytes:
        import subprocess
        res = subprocess.run([self._ensure_sevenzip()] + args, cwd=cwd, capture_output=True, timeout=timeout)
        if res.returncode != 0:
            err = (res.stderr or res.stdout or b"").decode("utf-8", "replace").strip()
            raise RuntimeError(f"7-Zip ({res.returncode}): {err[-500:]}")
        return res.stdout

    # --- ROMs inside archives ---

    def _archive_rom_entry(self, path: str, system: str, kind: str = None):
        """(name, size, crc32) of the one ROM inside an archive. Raises if there
        is none, or several (the plugin wouldn't know which one the emulator loads)."""
        exts = self._ROM_SYSTEMS[system][1]
        found = []
        if (kind or self._archive_kind(path)) == "zip":
            import zipfile
            with zipfile.ZipFile(path) as zf:
                for info in zf.infolist():
                    if not info.is_dir() and os.path.splitext(info.filename)[1].lower() in exts:
                        found.append((info.filename, info.file_size, f"{info.CRC & 0xFFFFFFFF:08x}"))
        else:
            listing = self._sevenzip(["l", "-slt", "-ba", "-spd", "--", path]).decode("utf-8", "replace")
            for block in re.split(r"\n\s*\n", listing):
                fields = dict(re.findall(r"^(\w[\w ]*?) = (.*)$", block, re.M))
                name = fields.get("Path", "")
                if not name or "D" in fields.get("Attributes", "")[:1] or fields.get("Folder") == "+":
                    continue
                if os.path.splitext(name)[1].lower() in exts:
                    found.append((name, int(fields.get("Size") or 0), (fields.get("CRC") or "").lower()))
        if len(found) != 1:
            raise ValueError(f"{len(found)} ROM {os.path.basename(path)} barruan")
        return found[0]

    def _read_rom_bytes(self, path: str, inner: str, kind: str = None) -> bytes:
        """The ROM's bytes: the file itself, or the ROM `inner` inside the archive
        `path` (`kind` "zip"/"7z"; by default from the file's extension)."""
        if kind is None:
            kind = self._archive_kind(path)
        if not kind:
            with open(path, "rb") as f:
                return f.read()
        if kind == "zip":
            import zipfile
            with zipfile.ZipFile(path) as zf:
                return zf.read(inner)
        return self._sevenzip(["e", "-so", "-spd", "--", path, inner])

    @staticmethod
    def _rom_header_size(system: str, data: bytes) -> int:
        """Bytes of header before the game data: NES iNES header (16), SNES
        copier header (512). Games are identified without it: its contents vary
        between dumps, and No-Intro's ids are of the headerless ROM."""
        if system == "nes" and data[:4] == b"NES\x1a":
            return 16
        if system == "snes" and len(data) % 1024 == 512:
            return 512
        return 0

    @classmethod
    def _rom_byte_order(cls, system: str, data: bytes) -> str:
        """N64: the ROM's byte order ("z64", "v64", "n64"), or "" if unknown
        (then the file is used as it is). Other systems: ""."""
        return cls._N64_MAGIC.get(bytes(data[:4]), "") if system == "n64" else ""

    @staticmethod
    def _swap_words(data: bytes, width: int) -> bytes:
        """`data` with the bytes of every `width`-byte word (2 or 4) reversed."""
        import array
        # array.byteswap() reverses each item's bytes: an item type of that size
        typecode = next((t for t in "HIL" if array.array(t).itemsize == width), None)
        if typecode:
            words = array.array(typecode, data)
            words.byteswap()
            return words.tobytes()
        # No such item type (not on any platform we know of): the slow way
        out = bytearray(len(data))
        for i in range(width):
            out[i::width] = data[width - 1 - i::width]
        return bytes(out)

    @classmethod
    def _n64_convert(cls, data: bytes, src: str, dst: str) -> bytes:
        """An N64 ROM in byte order `src`, in byte order `dst`."""
        if not src or not dst or src == dst:
            return data
        if len(data) % 4:
            raise ValueError(f"N64 ROMaren tamaina ez da 4ren multiploa ({len(data)} byte): ezin da byte-ordenaz aldatu")
        # z64 <-> v64 swaps the bytes of every 16-bit word, z64 <-> n64 reverses
        # every 32-bit word: each undoes itself. Other pairs go through z64.
        width = {"v64": 2, "n64": 4}
        for order in (src, dst):
            if order in width:
                data = cls._swap_words(data, width[order])
        return data

    def _rom_crc(self, system: str, data: bytes):
        """(CRC32 without the header, header size, byte order). N64: the CRC32
        of the ROM in z64 byte order, whatever its order."""
        import zlib
        order = self._rom_byte_order(system, data)
        if order and order != "z64":
            data = self._n64_convert(data, order, "z64")
        header = self._rom_header_size(system, data)
        return f"{zlib.crc32(memoryview(data)[header:]) & 0xFFFFFFFF:08x}", header, order

    def _rom_info(self, path: str, system: str, kind: str = None):
        """{"inner", "crc32", "header", "byteOrder"} of a ROM (file or archive;
        `kind` as in _read_rom_bytes): CRC32 without the header (N64: in z64
        order), header size, N64 byte order; cached by size + mtime. Returns
        (info, changed): changed=True if the cache was updated."""
        if kind is None:
            kind = self._archive_kind(path)
        st = os.stat(path)
        if st.st_size > self._ROM_MAX_SIZE:
            raise ValueError(f"ROM handiegia: {path}")
        cache = self._load_rom_hash_cache()
        hit = cache.get(path)
        # (N64 entries cached before 0.6.2 have no byteOrder: their CRC32 may
        # be of another byte order, so they are hashed again)
        if hit and hit.get("size") == st.st_size and hit.get("mtime") == st.st_mtime_ns \
                and isinstance(hit.get("crc32"), str) and isinstance(hit.get("header"), int) \
                and (system != "n64" or isinstance(hit.get("byteOrder"), str)):
            return {"inner": str(hit.get("inner") or ""), "crc32": hit["crc32"], "header": hit["header"],
                    "byteOrder": str(hit.get("byteOrder") or "")}, False
        inner = ""
        if kind:
            inner, size, _crc = self._archive_rom_entry(path, system, kind)
            if size > self._ROM_MAX_SIZE:
                raise ValueError(f"ROM handiegia: {path}")
        crc32, header, order = self._rom_crc(system, self._read_rom_bytes(path, inner, kind))
        info = {"inner": inner, "crc32": crc32, "header": header, "byteOrder": order}
        cache[path] = {"size": st.st_size, "mtime": st.st_mtime_ns, **info}
        return info, True

    def _read_emudeck_library(self) -> dict:
        """Blocking: the SRM shortcuts that launch a ROM, with the ROM's hashes."""
        with self._rom_lock:
            vdfs = self._shortcut_files()
            roms: dict = {}
            errors = []
            changed = False
            for path in vdfs:
                try:
                    with open(path, "rb") as f:
                        root = self._parse_binary_vdf(f.read())
                except Exception as e:  # e.g. another Steam user's file: skip it
                    decky.logger.warning(f"EmuDeck: cannot read {path}: {type(e).__name__}: {e}")
                    errors.append(f"{path}: {type(e).__name__}: {e}")
                    continue
                entries = root.get("shortcuts") or {}
                for entry in entries.values() if isinstance(entries, dict) else []:
                    if not isinstance(entry, dict):
                        continue
                    tokens = self._launch_tokens(entry)
                    found = self._rom_in_launch(tokens)
                    if not found:
                        continue
                    app_id = self._shortcut_app_id(entry)
                    if not app_id:
                        continue
                    system, rom_path = found
                    try:
                        info, new = self._rom_info(rom_path, system)
                    except Exception as e:
                        decky.logger.warning(f"EmuDeck: cannot read {rom_path}: {type(e).__name__}: {e}")
                        continue
                    changed = changed or new
                    base = os.path.splitext(rom_path)[0]
                    # Patched by us: the original ROM is kept next to it
                    backup = rom_path + self._ROM_BACKUP_SUFFIX
                    original = None
                    if os.path.isfile(backup):
                        try:
                            orig, new = self._rom_info(backup, system, self._archive_kind(rom_path))
                            original = {"crc32": orig["crc32"]}
                            changed = changed or new
                        except Exception as e:
                            decky.logger.warning(f"EmuDeck: cannot read {backup}: {type(e).__name__}: {e}")
                    roms[app_id] = {
                        "appId": app_id,
                        "system": system,
                        "romPath": rom_path,
                        "archive": self._archive_kind(rom_path),
                        "inner": info["inner"],
                        "crc32": info["crc32"],
                        # Header bytes before the game data (NES 16, SNES 512, else 0)
                        "header": info["header"],
                        # N64: "z64", "v64" or "n64" ("" if unknown); others ""
                        "byteOrder": info["byteOrder"],
                        "title": str(entry.get("AppName") or entry.get("appname") or ""),
                        **self._emulator_of(tokens),
                        # Patches RetroArch would apply now (soft-patching)
                        "patchFiles": [base + e for e in self._SOFTPATCH_EXTS if os.path.isfile(base + e)],
                        # CRC32 of the original ROM, if we patched it (null otherwise)
                        "original": original,
                    }
            if errors and len(errors) == len(vdfs):
                raise ValueError("; ".join(errors))
            # Forget the hashes of ROMs no shortcut uses any more
            cache = self._load_rom_hash_cache()
            used = {r["romPath"] for r in roms.values()} | \
                {r["romPath"] + self._ROM_BACKUP_SUFFIX for r in roms.values() if r["original"]}
            for p in [p for p in cache if p not in used]:
                del cache[p]
                changed = True
            if changed:
                self._save_rom_hash_cache()
            return {"ok": True, "present": True, "roms": list(roms.values())}

    async def get_emudeck_library(self, scan: bool = True):
        """EmuDeck's ROMs that have a Steam shortcut (added by Steam ROM Manager):
        app id, system, ROM path and hashes, emulator. scan=False: only whether
        EmuDeck is installed. Returns {"ok", "present", "roms": [...]} or
        {"ok": false, "error"}. The first call can take a while: every ROM is
        hashed once (then cached); a .7z ROM downloads 7-Zip the first time."""
        try:
            if not self._emudeck_present():
                return {"ok": True, "present": False, "roms": []}
            if not scan:
                return {"ok": True, "present": True, "roms": []}
            return await asyncio.to_thread(self._read_emudeck_library)
        except Exception as e:
            decky.logger.error(f"get_emudeck_library failed: {type(e).__name__}: {e}")
            return {"ok": False, "error": f"{type(e).__name__}: {e}"}

    # --- Applying IPS / BPS patches ---

    @staticmethod
    def _apply_ips(src: bytes, patch: bytes) -> bytes:
        if patch[:5] != b"PATCH":
            raise ValueError("Ez da IPS adabaki bat")
        out = bytearray(src)
        pos = 5
        while True:
            if pos + 3 > len(patch):
                raise ValueError("IPS adabakia osatu gabe dago")
            if patch[pos:pos + 3] == b"EOF":
                pos += 3
                if pos + 3 <= len(patch):  # optional: truncate the result
                    del out[int.from_bytes(patch[pos:pos + 3], "big"):]
                return bytes(out)
            offset = int.from_bytes(patch[pos:pos + 3], "big")
            size = int.from_bytes(patch[pos + 3:pos + 5], "big")
            pos += 5
            if size == 0:  # run of one byte
                size = int.from_bytes(patch[pos:pos + 2], "big")
                data = patch[pos + 2:pos + 3] * size
                pos += 3
            else:
                data = patch[pos:pos + size]
                pos += size
            if len(data) != size:
                raise ValueError("IPS adabakia osatu gabe dago")
            if offset + size > len(out):
                out.extend(b"\0" * (offset + size - len(out)))
            out[offset:offset + size] = data

    @staticmethod
    def _apply_bps(src: bytes, patch: bytes) -> bytes:
        import zlib
        if patch[:4] != b"BPS1" or len(patch) < 16:
            raise ValueError("Ez da BPS adabaki bat")
        n = len(patch)
        src_crc, dst_crc, patch_crc = (int.from_bytes(patch[n - i:n - i + 4], "little") for i in (12, 8, 4))
        if zlib.crc32(patch[:-4]) & 0xFFFFFFFF != patch_crc:
            raise ValueError("BPS adabakia hondatuta dago")
        if zlib.crc32(src) & 0xFFFFFFFF != src_crc:
            raise ValueError("Adabakia ez dago ROM honetarako egina (jatorrizko ROMaren CRC32a ez dator bat)")
        pos = 4

        def number() -> int:
            nonlocal pos
            data, shift = 0, 1
            while True:
                x = patch[pos]
                pos += 1
                data += (x & 0x7F) * shift
                if x & 0x80:
                    return data
                shift <<= 7
                data += shift

        src_size, dst_size, meta_size = number(), number(), number()
        pos += meta_size
        if len(src) != src_size:
            raise ValueError("Adabakia ez dago ROM honetarako egina (tamaina ez dator bat)")
        out = bytearray()
        src_rel = dst_rel = 0
        end = len(patch) - 12
        while pos < end:
            data = number()
            cmd, length = data & 3, (data >> 2) + 1
            if cmd == 0:  # SourceRead
                out += src[len(out):len(out) + length]
            elif cmd == 1:  # TargetRead
                out += patch[pos:pos + length]
                pos += length
            elif cmd == 2:  # SourceCopy
                d = number()
                src_rel += -(d >> 1) if d & 1 else d >> 1
                out += src[src_rel:src_rel + length]
                src_rel += length
            else:  # TargetCopy (may overlap what it writes)
                d = number()
                dst_rel += -(d >> 1) if d & 1 else d >> 1
                if dst_rel + length <= len(out):
                    out += out[dst_rel:dst_rel + length]
                else:
                    for i in range(length):
                        out.append(out[dst_rel + i])
                dst_rel += length
        if len(out) != dst_size or zlib.crc32(out) & 0xFFFFFFFF != dst_crc:
            raise ValueError("Adabakia aplikatu ondoren ROMa ez da espero zena")
        return bytes(out)

    @staticmethod
    def _shift_ips(patch: bytes, delta: int) -> bytes:
        """The same IPS with every offset moved by `delta` bytes: an IPS made for
        a headerless SNES ROM, for a file with a 512-byte copier header."""
        if patch[:5] != b"PATCH":
            raise ValueError("Ez da IPS adabaki bat")
        out = bytearray(b"PATCH")
        pos = 5

        def offset3(value: int) -> bytes:
            # 0x454F46 reads as "EOF": no record can start there
            if not 0 <= value <= 0xFFFFFF or value == 0x454F46:
                raise ValueError("IPS adabakia ezin da goiburudun ROMera egokitu")
            return value.to_bytes(3, "big")

        while True:
            if pos + 3 > len(patch):
                raise ValueError("IPS adabakia osatu gabe dago")
            if patch[pos:pos + 3] == b"EOF":
                out += b"EOF"
                pos += 3
                if pos + 3 <= len(patch):  # optional: truncate the result
                    out += offset3(int.from_bytes(patch[pos:pos + 3], "big") + delta)
                return bytes(out)
            offset = int.from_bytes(patch[pos:pos + 3], "big")
            size = int.from_bytes(patch[pos + 3:pos + 5], "big")
            body = 2 + 1 if size == 0 else size  # run of one byte: count + value
            record = patch[pos + 3:pos + 5 + body]
            if len(record) != 2 + body:
                raise ValueError("IPS adabakia osatu gabe dago")
            out += offset3(offset + delta) + record
            pos += 5 + body

    @staticmethod
    def _bps_source_crc(patch: bytes) -> int:
        n = len(patch)
        return int.from_bytes(patch[n - 12:n - 8], "little")

    @staticmethod
    def _patch_format(patch: bytes) -> str:
        if patch[:5] == b"PATCH":
            return ".ips"
        if patch[:4] == b"BPS1":
            return ".bps"
        raise ValueError("Adabaki formatu ezezaguna: IPS edo BPS izan behar du")

    def _check_rom_path(self, rom_path: str) -> str:
        if not isinstance(rom_path, str) or not os.path.isabs(rom_path) or not os.path.isfile(rom_path):
            raise ValueError(f"ROMa ez da aurkitu: {rom_path}")
        system = self._rom_system(rom_path)
        if not system:
            raise ValueError(f"Ez da ROM bat: {rom_path}")
        return system

    def _undo_rom_patch(self, rom_path: str, patch_file: str, log: list) -> bool:
        """Remove our soft patch and/or restore the original ROM. True if anything was undone."""
        done = False
        base = os.path.splitext(rom_path)[0]
        if patch_file and os.path.isfile(patch_file):
            # Only a patch named after this ROM, next to it
            if os.path.splitext(patch_file)[0] != base or os.path.splitext(patch_file)[1].lower() not in self._SOFTPATCH_EXTS:
                raise ValueError(f"Ez da ROM honen adabakia: {patch_file}")
            os.remove(patch_file)
            log.append(f"Ezabatuta: {patch_file}")
            done = True
        backup = rom_path + self._ROM_BACKUP_SUFFIX
        if os.path.isfile(backup):
            os.replace(backup, rom_path)
            log.append(f"Jatorrizko ROMa berreskuratuta: {rom_path}")
            done = True
        return done

    def _hard_patch(self, rom_path: str, inner: str, patch: bytes, ext: str, log: list, orders=("", "")) -> bytes:
        """Patch the ROM (inside its archive, if packed), keeping the original.
        orders: N64 (ROM's byte order, patch's byte order): the ROM is patched
        in the patch's order and kept in its own. Returns the patched ROM."""
        import shutil
        import tempfile
        backup = rom_path + self._ROM_BACKUP_SUFFIX
        tmp = backup + ".tmp"
        shutil.copy2(rom_path, tmp)
        os.replace(tmp, backup)
        log.append(f"Jatorrizko ROMaren kopia: {backup}")
        try:
            return self._hard_patch_from(rom_path, backup, inner, patch, ext, log, orders)
        except Exception:
            # Leave the original ROM in place, and no backup behind
            if os.path.isfile(backup):
                os.replace(backup, rom_path)
            raise

    def _hard_patch_from(self, rom_path: str, backup: str, inner: str, patch: bytes, ext: str, log: list,
                         orders=("", "")) -> bytes:
        import shutil
        import tempfile
        kind = self._archive_kind(rom_path)
        rom_order, patch_order = orders
        src = self._n64_convert(self._read_rom_bytes(backup, inner, kind), rom_order, patch_order)
        out = self._apply_ips(src, patch) if ext == ".ips" else self._apply_bps(src, patch)
        del src
        out = self._n64_convert(out, patch_order, rom_order)
        folder = os.path.dirname(rom_path)
        if not kind:
            tmp = rom_path + ".ez13-tmp"
            with open(tmp, "wb") as f:
                f.write(out)
            os.replace(tmp, rom_path)
        elif kind == "zip":
            import zipfile
            tmp = rom_path + ".ez13-tmp"
            with zipfile.ZipFile(backup) as zin, zipfile.ZipFile(tmp, "w", zipfile.ZIP_DEFLATED) as zout:
                for info in zin.infolist():
                    data = out if info.filename == inner else zin.read(info)
                    zout.writestr(info, data, compress_type=zipfile.ZIP_DEFLATED)
            os.replace(tmp, rom_path)
        else:
            work = tempfile.mkdtemp(prefix=".ez13-", dir=folder)
            try:
                archive = os.path.join(work, "rom.7z")
                shutil.copy2(backup, archive)
                target = os.path.join(work, inner)
                os.makedirs(os.path.dirname(target), exist_ok=True)
                with open(target, "wb") as f:
                    f.write(out)
                self._sevenzip(["u", "-spd", "--", archive, inner], cwd=work)
                os.replace(archive, rom_path)
            finally:
                shutil.rmtree(work, ignore_errors=True)
        log.append(f"Adabakia aplikatuta: {rom_path}" + (f" ({inner})" if inner else ""))
        return out

    def _install_rom_patch(self, rom_path: str, patch_path: str, soft: bool, previous_patch_file: str,
                           patch_order: str, state: dict) -> dict:
        with self._rom_lock:
            system = self._check_rom_path(rom_path)
            with open(patch_path, "rb") as f:
                patch = f.read()
            ext = self._patch_format(patch)
            log = []
            # A previous install of ours first goes away: always patch the original
            state["undone"] = self._undo_rom_patch(rom_path, previous_patch_file, log)
            base = os.path.splitext(rom_path)[0]
            # Patches next to the ROM that aren't ours: RetroArch would apply them too
            foreign = [base + e for e in self._SOFTPATCH_EXTS if os.path.isfile(base + e)]
            inner = self._archive_rom_entry(rom_path, system)[0] if self._archive_kind(rom_path) else ""
            # The patch must fit the file as it is (RetroArch patches it as is)
            need = ext == ".bps" or (ext == ".ips" and system == "snes") or system == "n64"
            rom_bytes = self._read_rom_bytes(rom_path, inner) if need else b""
            header = self._rom_header_size(system, rom_bytes) if need else 0
            # N64: the patch is for one byte order (z64 if the installer doesn't say)
            orders = ("", "")
            if system == "n64":
                if patch_order not in ("z64", "v64", "n64"):
                    patch_order = "z64"
                rom_order = self._rom_byte_order(system, rom_bytes)
                if not rom_order:
                    log.append("Ezin izan da ROMaren byte-ordena jakin: dagoen bezala erabiliko da.")
                elif rom_order != patch_order:
                    orders = (rom_order, patch_order)
                    rom_bytes = self._n64_convert(rom_bytes, rom_order, patch_order)
                    log.append(f"ROMa {rom_order} byte-ordenan dago eta adabakia {patch_order}rako egina: "
                               f"{patch_order}ra bihurtu, adabakia aplikatu eta {rom_order}ra itzuliko da.")
                    # RetroArch would apply it to the file as it is: patch the ROM instead
                    soft = False
            if ext == ".ips" and system == "snes" and header:
                # SNES IPS patches are made for the headerless ROM (No-Intro)
                patch = self._shift_ips(patch, header)
                log.append(f"ROMak {header} byteko goiburua du: adabakia horretara egokituta.")
            if ext == ".bps":
                import zlib
                if zlib.crc32(rom_bytes) & 0xFFFFFFFF != self._bps_source_crc(patch):
                    if system == "n64" and rom_order:
                        # The hub may give the wrong byte order: say which one fits
                        for other in ("z64", "v64", "n64"):
                            if other != patch_order and zlib.crc32(self._n64_convert(rom_bytes, patch_order, other)) \
                                    & 0xFFFFFFFF == self._bps_source_crc(patch):
                                raise ValueError(f"BPS adabakia {other} byte-ordenako ROMetik egina dago, baina hub-ak "
                                                 f"{patch_order} dio: hub-eko datuak zuzendu behar dira.")
                    raise ValueError("BPS adabakia ez dago ROM fitxategi honetarako egina: beste fitxategi batetik egin zen "
                                     "(goiburua, byte-ordena edo bertsioa desberdina).")
            del rom_bytes
            if soft:
                dest = base + ext
                if foreign and foreign != [dest]:
                    raise ValueError("Badago beste adabaki bat ROMaren ondoan: " + ", ".join(foreign) +
                                     ". Ezabatu edo aldatu izena, eta saiatu berriro.")
                if foreign == [dest]:
                    with open(dest, "rb") as f:
                        if f.read() != patch:
                            raise ValueError(f"Badago beste adabaki bat ROMaren ondoan: {dest}. Ezabatu edo aldatu izena, eta saiatu berriro.")
                    log.append(f"Adabakia lehendik zegoen: {dest}")
                else:
                    tmp = dest + ".ez13-tmp"
                    with open(tmp, "wb") as f:
                        f.write(patch)
                    os.replace(tmp, dest)
                    log.append(f"Adabakia ROMaren ondoan: {dest}")
                log.append("RetroArch-ek jokoa abiaraztean aplikatuko du.")
                info, changed = self._rom_info(rom_path, system)
                if changed:
                    self._save_rom_hash_cache()
                return {"ok": True, "method": "soft", "patchFile": dest, "crc32": info["crc32"], "log": log}
            if foreign:
                raise ValueError("Badago beste adabaki bat ROMaren ondoan: " + ", ".join(foreign) +
                                 ". Ezabatu edo aldatu izena, eta saiatu berriro.")
            out = self._hard_patch(rom_path, inner, patch, ext, log, orders)
            crc32, header, order = self._rom_crc(system, out)
            st = os.stat(rom_path)
            self._load_rom_hash_cache()[rom_path] = {"size": st.st_size, "mtime": st.st_mtime_ns, "inner": inner,
                                                     "crc32": crc32, "header": header, "byteOrder": order}
            self._save_rom_hash_cache()
            return {"ok": True, "method": "hard", "patchFile": "", "crc32": crc32, "log": log}

    async def install_rom_patch(self, rom_path: str, patch_path: str, soft: bool, previous_patch_file: str = "",
                                byte_order: str = ""):
        """Install a translation patch (IPS/BPS) for a ROM: next to it if `soft`
        (RetroArch applies it), else into the ROM itself (inside its archive),
        keeping the original. A previous install of ours is undone first.
        byte_order: N64, the byte order the patch was made from ("z64" if
        empty); a ROM in another order is converted to it and hard-patched.
        Returns {"ok", "method": "soft"|"hard", "patchFile", "crc32", "log"}
        (hashes of the ROM afterwards) or {"ok": false, "error", "undone"}
        (undone: the previous translation was removed before the error)."""
        state = {"undone": False}
        try:
            return await asyncio.to_thread(self._install_rom_patch, rom_path, patch_path, bool(soft),
                                           previous_patch_file or "", str(byte_order or ""), state)
        except Exception as e:
            decky.logger.error(f"install_rom_patch failed: {type(e).__name__}: {e}")
            return {"ok": False, "error": str(e), "undone": state["undone"]}

    async def uninstall_rom_patch(self, rom_path: str, patch_file: str = ""):
        """Undo a translation: delete our soft patch, or restore the original ROM.
        Returns {"ok", "log"} or {"ok": false, "error"}."""
        def run():
            with self._rom_lock:
                self._check_rom_path(rom_path)
                log = []
                if not self._undo_rom_patch(rom_path, patch_file or "", log):
                    raise ValueError("Ez dago desinstalatzeko ezer: ez adabakirik, ez jatorrizko ROMaren kopiarik")
                return {"ok": True, "log": log}
        try:
            return await asyncio.to_thread(run)
        except Exception as e:
            decky.logger.error(f"uninstall_rom_patch failed: {type(e).__name__}: {e}")
            return {"ok": False, "error": str(e)}

    async def _main(self):
        import threading
        self._jobs: dict = {}
        self._rom_lock = threading.Lock()
        self._rom_hashes = None
        self._unifideck_cache = None
        self._heroic_cache = None
        self._heroic_last_good = {}
        self._update_candidate = None
        self._remove_stale_updates()
        decky.logger.info(f"Ez Deck 13 loaded (version {self._plugin_identity()['version']})")

    async def _unload(self):
        decky.logger.info("Ez Deck 13 unloaded")
