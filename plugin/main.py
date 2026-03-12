import asyncio
import os
import re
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

    async def start_command(self, command: str, cwd: str):
        """Start a shell command in the background. Returns {"ok": true, "job_id": "..."}."""
        try:
            env = os.environ.copy()
            env["PATH"] = "/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin:" + env.get("PATH", "")
            env.pop("LD_PRELOAD", None)
            env.pop("LD_LIBRARY_PATH", None)
            proc = await asyncio.create_subprocess_exec(
                "bash", "-c", command,
                cwd=cwd,
                stdout=asyncio.subprocess.PIPE,
                stderr=asyncio.subprocess.PIPE,
                env=env,
            )
            job_id = str(uuid.uuid4())[:8]
            job = {"proc": proc, "stdout": [], "stderr": [], "done": False, "returncode": None}
            self._jobs[job_id] = job
            asyncio.create_task(self._watch_job(job_id))
            return {"ok": True, "job_id": job_id}
        except Exception as e:
            decky.logger.error(f"start_command error: {e}")
            return {"ok": False, "error": str(e)}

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
        return {
            "ok": True,
            "done": job["done"],
            "returncode": job["returncode"],
            "stdout": "".join(job["stdout"]),
            "stderr": "".join(job["stderr"]),
        }

    async def cleanup_job(self, job_id: str):
        """Remove a finished job from memory."""
        self._jobs.pop(job_id, None)
        return {"ok": True}

    async def cancel_job(self, job_id: str):
        """Kill a running job and remove it from memory."""
        job = self._jobs.pop(job_id, None)
        if job:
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
