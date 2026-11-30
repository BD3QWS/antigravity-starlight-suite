#!/usr/bin/env bash
# antigravity-starlight-suite — macOS Clean Uninstaller
set -euo pipefail

INSTALL_DIR="${HOME}/.local/share/antigravity-starlight"
BIN_LINK="${HOME}/.local/bin/agy-starlight"
DESKTOP_CMD="${HOME}/Desktop/Antigravity Starlight.command"

echo "[starlight] Removing antigravity-starlight-suite..."
rm -rf "${INSTALL_DIR}"
rm -f "${BIN_LINK}" "${DESKTOP_CMD}"

echo "[starlight] Uninstalled cleanly."
echo "  Your official Antigravity.app was never modified — simply launch Antigravity as usual."
