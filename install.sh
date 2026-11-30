#!/usr/bin/env bash
# antigravity-starlight-suite — macOS Zero-Invasive Installer
set -euo pipefail

REPO_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
INSTALL_DIR="${HOME}/.local/share/antigravity-starlight"
BIN_DIR="${HOME}/.local/bin"
BIN_LINK="${BIN_DIR}/agy-starlight"
DESKTOP_CMD="${HOME}/Desktop/Antigravity Starlight.command"

WITH_ZH=0
NO_PET=0
NO_MOTION=0
NO_EFFORT=0
MAKE_DESKTOP=0

while [[ $# -gt 0 ]]; do
  case "$1" in
    --with-zh) WITH_ZH=1; shift ;;
    --no-pet) NO_PET=1; shift ;;
    --no-motion) NO_MOTION=1; shift ;;
    --no-effort) NO_EFFORT=1; shift ;;
    --desktop) MAKE_DESKTOP=1; shift ;;
    -h|--help)
      cat <<'EOF'
Usage: ./install.sh [options]

Options:
  --with-zh    Bundle the optional zh-CN UI localization overlay
  --no-pet     Exclude the desktop cat-girl pet widget
  --no-motion  Exclude the dynamic starlight canvas engine
  --no-effort  Exclude the reasoning effort slider
  --desktop    Also place a clickable "Antigravity Starlight.command" on Desktop
  -h, --help   Show this help message
EOF
      exit 0
      ;;
    *)
      echo "[starlight] Unknown option: $1" >&2
      exit 1
      ;;
  esac
done

if ! command -v node >/dev/null 2>&1; then
  echo "[starlight] Error: Node.js (>= 18) is required. Install via https://nodejs.org or 'brew install node'." >&2
  exit 1
fi

NODE_MAJOR="$(node -p "Number(process.versions.node.split('.')[0])")"
if [[ "${NODE_MAJOR}" -lt 18 ]]; then
  echo "[starlight] Error: Node.js >= 18 is required (found v$(node -v))." >&2
  exit 1
fi

echo "[starlight] Installing to ${INSTALL_DIR} (non-invasive; Antigravity.app is never modified)..."
mkdir -p "${INSTALL_DIR}" "${BIN_DIR}"
rm -rf "${INSTALL_DIR}/core" "${INSTALL_DIR}/assets" "${INSTALL_DIR}/packs" "${INSTALL_DIR}/scripts"
cp -R "${REPO_DIR}/core" "${INSTALL_DIR}/core"
cp -R "${REPO_DIR}/assets" "${INSTALL_DIR}/assets"
cp -R "${REPO_DIR}/packs" "${INSTALL_DIR}/packs"
cp -R "${REPO_DIR}/scripts" "${INSTALL_DIR}/scripts"

BUILD_ARGS=(--out "${INSTALL_DIR}/dist/starlight-bundle.js")
[[ "${WITH_ZH}" -eq 1 ]] && BUILD_ARGS+=(--with-zh)
[[ "${NO_PET}" -eq 1 ]] && BUILD_ARGS+=(--no-pet)
[[ "${NO_MOTION}" -eq 1 ]] && BUILD_ARGS+=(--no-motion)
[[ "${NO_EFFORT}" -eq 1 ]] && BUILD_ARGS+=(--no-effort)

node "${INSTALL_DIR}/scripts/build-bundle.mjs" "${BUILD_ARGS[@]}"

cat > "${BIN_LINK}" <<EOF
#!/usr/bin/env bash
set -euo pipefail
exec node "${INSTALL_DIR}/scripts/launch-starlight.mjs" --bundle "${INSTALL_DIR}/dist/starlight-bundle.js" "\$@"
EOF
chmod +x "${BIN_LINK}"

if [[ "${MAKE_DESKTOP}" -eq 1 ]]; then
  cat > "${DESKTOP_CMD}" <<EOF
#!/usr/bin/env bash
"${BIN_LINK}" &
EOF
  chmod +x "${DESKTOP_CMD}"
  echo "[starlight] Created Desktop launcher: ${DESKTOP_CMD}"
fi

echo ""
echo "[starlight] Installation complete!"
echo "  Run: ${BIN_LINK}"
if [[ ":${PATH}:" != *":${BIN_DIR}:"* ]]; then
  echo "  Tip: Add ${BIN_DIR} to your PATH so you can run 'agy-starlight' anywhere:"
  echo "       echo 'export PATH=\"\$HOME/.local/bin:\$PATH\"' >> ~/.zshrc && source ~/.zshrc"
fi
echo "  Note: Fully quit any running Antigravity window first (Cmd+Q), then start via agy-starlight."
