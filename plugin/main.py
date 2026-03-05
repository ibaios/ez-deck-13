import asyncio
import os
import re
import tempfile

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

    async def run_command(self, command: str, cwd: str):
        """Run a shell command. Returns {"ok": true, "returncode": N} or {"ok": false, "error": "..."}."""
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
            stdout, stderr = await asyncio.wait_for(proc.communicate(), timeout=300)
            if stdout:
                decky.logger.info(f"stdout: {stdout.decode(errors='replace')}")
            if stderr:
                decky.logger.warning(f"stderr: {stderr.decode(errors='replace')}")
            return {
                "ok": True,
                "returncode": proc.returncode if proc.returncode is not None else -1,
                "stdout": stdout.decode(errors="replace"),
                "stderr": stderr.decode(errors="replace"),
            }
        except asyncio.TimeoutError:
            decky.logger.error("Command timed out")
            try:
                proc.kill()
            except Exception:
                pass
            return {"ok": False, "error": "Komandoak denbora-muga gainditu du (5 min)"}
        except Exception as e:
            decky.logger.error(f"run_command error: {e}")
            return {"ok": False, "error": str(e)}

    async def _main(self):
        decky.logger.info("Ez Deck 13 loaded")

    async def _unload(self):
        decky.logger.info("Ez Deck 13 unloaded")
