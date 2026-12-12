# BPS patches: autofill in jokoak.php (future)

Status: for later. Nothing of this is implemented. The first ROM translation (Super Mario World, USA dump) is an IPS patch.

## IPS vs BPS
- **IPS** (1990s): a list of "write these bytes at this position". It has no checksums, so it applies to *any* file without complaint: a wrong dump, or a SNES ROM with a 512-byte copier header, gives a broken game and no error. Positions are limited to 16 MiB, which is fine for NES/SNES/GB but not for bigger GBA, N64 or NDS dumps.
- **BPS** (byuu, modern): stores the size and CRC32 of the source ROM, of the result, and of the patch itself. Flips refuses a wrong source ROM and checks the result. It has no size limit and the patches are usually smaller. Flips, RetroArch soft-patching and the web patchers (Rom Patcher JS) support it.
- BPS is a general format for any system, not only SNES.
- Its only cost: you need the original ROM to create one (`flips --create --bps original.sfc translated.sfc patch.bps`). To convert an existing IPS: apply it to the correct ROM, then create the BPS from original + result.

The plugin doesn't care which format a translation uses: it runs the installer with `$(rompath)`, and it only offers the install when the ROM's hash matches the dump in the API. So an IPS is still only applied to the right ROM through the plugin.

## What BPS would add to jokoak.php
A BPS file ends with three CRC32s (little-endian, 4 bytes each): source, target, patch. The header (`BPS1` + varints) also has the source and target sizes.

1. **Choosing the dump automatically.** The translator pastes the patch's URL (or uploads the file). jokoak.php downloads it, reads the source CRC32 and size, and looks the dump up in `rom-dats/<system>.json` (the same lookup as typing a CRC32 by hand today). The translator no longer has to pick the region (USA, Europe…) from the suggestions, which is where mistakes happen.
2. **The patched hash.** The target CRC32 is the ROM's CRC32 after the patch. It could be saved in the API (e.g. `roms[].patchedCrc32`) so the plugin recognises an already translated ROM without its local record (`ezdeck13_rom_installs`). That covers a plugin reinstall, "Garbitu datuak", and ROMs patched by hand.
3. **A check before saving.** If the chosen dump's CRC32 isn't the patch's source CRC32, warn: the patch is for another dump.

## Open points
- Many installers are scripts that download the patch themselves (like smw-eu.sh), so the patch's URL isn't the installer's `url`. jokoak.php would need a separate "patch URL" field, or the installer script generator could produce scripts from a patch URL.
- `patchedCrc32` changes with each version of the patch: the plugin should accept the patched hashes of older versions too (keep a list), or treat an older patched hash as "update available".
- Patches made for headered SNES ROMs (rare today) would have a source CRC that isn't in No-Intro's headerless list.
