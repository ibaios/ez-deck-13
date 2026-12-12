You cannot directly convert an .xdelta file into a .bps file on its own because patches only store differences rather than the full game data. To make the switch, apply the .xdelta patch to your clean N64 ROM first, then use that newly patched ROM to generate a fresh .bps patch.

Step 1: Apply the .xdelta Patch

1. Open the browser-based Rom Patcher JS tool.
2. Upload your clean, unmodified base N64 ROM (typically a .z64 file) into the ROM file slot.
3. Upload your .xdelta file into the Patch file slot.
4. Click Apply patch and save the resulting modified ROM to your device.

Step 2: Create the .bps Patch

1. Download and open Floating IPS (Flips) on Windows or Linux.
2. Click the Create Patch button.
3. Select your clean, unmodified base N64 ROM when prompted for the original file.
4. Select the modified ROM you created in Step 1 when prompted for the modified file.
5. Choose a destination folder and save the file with a .bps extension.

Key Requirements

• Keep the Clean ROM. You must retain the exact unmodified base ROM from Step 1 to compare against the patched ROM in Step 2.
• Match File Extensions. Ensure both your clean ROM and your newly patched ROM use the same N64 byte-order format (usually .z64) so soft-patching works properly in emulators later.
If you're using macOS or need to batch-convert multiple patches at once using command-line tools, let me know your operating system and I can give you the exact commands.