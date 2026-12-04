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

    async def _main(self):
        self._jobs: dict = {}
        decky.logger.info("Ez Deck 13 loaded")

    async def _unload(self):
        decky.logger.info("Ez Deck 13 unloaded")
