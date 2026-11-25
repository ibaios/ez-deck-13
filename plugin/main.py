import asyncio
import os
import re
import shlex
import shutil
import signal
import tempfile
import uuid

import decky


class Plugin:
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
        """Write base64-encoded file content to a temp directory. Returns {"ok": true, "path": "..."} or {"ok": false, "error": "..."}."""
        try:
            import base64
            tmpdir = tempfile.mkdtemp(prefix="ezdeck13_")
            dest = os.path.join(tmpdir, filename)
            with open(dest, "wb") as f:
                f.write(base64.b64decode(content_b64))
            os.chmod(dest, 0o755)
            return {"ok": True, "path": dest}
        except Exception as e:
            decky.logger.error(f"save_installer failed: {e}")
            return {"ok": False, "error": str(e)}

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

    async def prepare_app(self, command: str, cwd: str):
        """Prepare a GUI installer to be launched *by Steam* (as a temporary
        non-Steam shortcut), so gamescope shows its window in Gaming Mode.

        Writes a wrapper script that runs the installer and records its pid,
        output and exit code in a job dir; the frontend creates the shortcut
        pointing at that script and polls get_job_status as usual.
        Returns {"ok": true, "job_id", "script", "start_dir"}."""
        try:
            argv = self._resolve_app(command, cwd)
            jobdir = tempfile.mkdtemp(prefix="ezdeck13_job_")
            q = shlex.quote
            d = q(jobdir)
            script = os.path.join(jobdir, "run.sh")
            with open(script, "w") as f:
                f.write(
                    "#!/bin/bash\n"
                    f"echo $$ > {d}/pid\n"
                    f"cd {q(cwd)} || {{ echo 127 > {d}/exitcode; exit 127; }}\n"
                    f"{' '.join(q(a) for a in argv)} >>{d}/stdout.log 2>>{d}/stderr.log\n"
                    "rc=$?\n"
                    f"echo \"$rc\" > {d}/exitcode.tmp && mv {d}/exitcode.tmp {d}/exitcode\n"
                    "exit $rc\n"
                )
            os.chmod(script, 0o755)
            job_id = str(uuid.uuid4())[:8]
            self._jobs[job_id] = {"kind": "app", "dir": jobdir}
            decky.logger.info(f"[job:{job_id}] app prepared: {argv} (wrapper {script})")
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

    async def _main(self):
        self._jobs: dict = {}
        decky.logger.info("Ez Deck 13 loaded")

    async def _unload(self):
        decky.logger.info("Ez Deck 13 unloaded")
