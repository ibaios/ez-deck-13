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
                    "[ez-deck-13] " + " ".join(f"{k}={v}" for k, v in sorted(session.items())) + "\n"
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
            job = {"proc": proc, "stdout": preamble, "stderr": [], "done": False, "returncode": None}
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
        dir; the frontend polls get_job_status as usual.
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
                    f"{run_line} >>{d}/stdout.log 2>>{d}/stderr.log\n"
                    "rc=$?\n"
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
    def _read_tail(path: str, limit: int = 200_000) -> str:
        try:
            with open(path, "rb") as f:
                f.seek(0, os.SEEK_END)
                size = f.tell()
                f.seek(max(0, size - limit))
                return f.read().decode(errors="replace")
        except FileNotFoundError:
            return ""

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

        async def read_stream(stream, lines, label):
            while True:
                line = await stream.readline()
                if not line:
                    break
                decoded = line.decode(errors="replace")
                lines.append(decoded)
                if len(lines) > MAX_LINES:
                    del lines[:len(lines) - MAX_LINES]
                decky.logger.info(f"[job:{job_id}:{label}] {decoded.rstrip()}")

        await asyncio.gather(
            read_stream(proc.stdout, job["stdout"], "out"),
            read_stream(proc.stderr, job["stderr"], "err"),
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
                "stdout": self._read_tail(os.path.join(d, "stdout.log")),
                "stderr": self._read_tail(os.path.join(d, "stderr.log")),
            }
        return {
            "ok": True,
            "done": job["done"],
            "returncode": job["returncode"],
            "stdout": "".join(job["stdout"]),
            "stderr": "".join(job["stderr"]),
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

        def stamp(p):
            try:
                st = os.stat(p)
                return (p, st.st_mtime_ns, st.st_size)
            except OSError:
                return (p, None, None)

        key = tuple(stamp(p) for p in vdfs + [games_map])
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
        errors = []
        for path in vdfs:
            try:
                with open(path, "rb") as f:
                    root = self._parse_binary_vdf(f.read())
            except Exception as e:  # e.g. another Steam user's file: skip it
                decky.logger.warning(f"Unifideck: cannot read {path}: {type(e).__name__}: {e}")
                errors.append(f"{path}: {type(e).__name__}: {e}")
                continue
            entries = root.get("shortcuts") or {}
            for entry in entries.values() if isinstance(entries, dict) else []:
                if not isinstance(entry, dict):
                    continue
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

        if errors and len(errors) == len(vdfs):
            raise ValueError("; ".join(errors))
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

    async def _main(self):
        self._jobs: dict = {}
        self._unifideck_cache = None
        self._update_candidate = None
        self._remove_stale_updates()
        decky.logger.info(f"Ez Deck 13 loaded (version {self._plugin_identity()['version']})")

    async def _unload(self):
        decky.logger.info("Ez Deck 13 unloaded")
