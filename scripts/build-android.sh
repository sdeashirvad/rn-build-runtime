#!/usr/bin/env bash
# ──────────────────────────────────────────────────────────────────────────────
# rn-build-runtime — Android Build Script
# Runs inside the Docker container.
# Mounts: /workspace (Expo project), /dist (output)
# Env:    BUILD_TYPE=apk|aab  (default: apk)
# ──────────────────────────────────────────────────────────────────────────────
set -euo pipefail

BUILD_TYPE="${BUILD_TYPE:-apk}"
WORKSPACE="/workspace"
OUTPUT_DIR="/dist"
ANDROID_DIR="${WORKSPACE}/android"

echo ""
echo "══════════════════════════════════════════════════"
echo "  rn-build-runtime — Android Build"
echo "  Build type : ${BUILD_TYPE^^}"
echo "  Node       : $(node --version)"
echo "  Java       : $(java -version 2>&1 | head -1)"
echo "══════════════════════════════════════════════════"
echo ""

# ── 1. Validate workspace ─────────────────────────────────────────────────────
if [ ! -f "${WORKSPACE}/package.json" ]; then
  echo "[ERROR] No package.json found in /workspace"
  echo "        Mount your Expo project root to /workspace"
  exit 1
fi

echo "[INFO] Workspace: ${WORKSPACE}"
echo "[INFO] Project:   $(node -p "require('${WORKSPACE}/package.json').name" 2>/dev/null || echo 'unknown')"

# ── 2. Install npm dependencies ───────────────────────────────────────────────
echo ""
echo "[INFO] Installing npm dependencies..."
cd "${WORKSPACE}"

if [ -f "yarn.lock" ]; then
  npm install -g yarn --silent
  yarn install --frozen-lockfile --non-interactive 2>&1
elif [ -f "pnpm-lock.yaml" ]; then
  npm install -g pnpm --silent
  pnpm install --frozen-lockfile 2>&1
else
  npm install --legacy-peer-deps 2>&1
fi

echo "[OK]   Dependencies installed"

# ── 3. Generate native Android project (Expo prebuild) ────────────────────────
echo ""
echo "[INFO] Running expo prebuild..."

if ! command -v expo &> /dev/null; then
  npm install -g expo-cli --silent 2>&1 || true
fi

npx expo prebuild --platform android --non-interactive 2>&1 || {
  echo "[WARN] expo prebuild exited with non-zero status — continuing"
}

echo "[OK]   Prebuild complete"

# ── 4. Validate Android project ───────────────────────────────────────────────
if [ ! -d "${ANDROID_DIR}" ]; then
  echo "[ERROR] No android/ directory found after prebuild"
  echo "        Ensure your Expo app supports the Android platform"
  exit 1
fi

echo "[INFO] Android project found at ${ANDROID_DIR}"

# ── 5. Run Gradle build ───────────────────────────────────────────────────────
echo ""
cd "${ANDROID_DIR}"

# Make gradlew executable
chmod +x gradlew 2>/dev/null || true

if [ "${BUILD_TYPE}" = "aab" ]; then
  echo "[INFO] Building AAB (Android App Bundle)..."
  ./gradlew bundleRelease \
    --no-daemon \
    --stacktrace \
    -Pandroid.suppressUnsupportedOptionWarnings=true \
    2>&1

  ARTIFACT_PATH=$(find "${ANDROID_DIR}" -name "*.aab" -not -path "*/intermediates/*" | head -1)
else
  echo "[INFO] Building APK..."
  ./gradlew assembleRelease \
    --no-daemon \
    --stacktrace \
    -Pandroid.suppressUnsupportedOptionWarnings=true \
    2>&1

  ARTIFACT_PATH=$(find "${ANDROID_DIR}" -name "*.apk" -not -path "*/intermediates/*" | head -1)
fi

# ── 6. Copy artifact to /dist ─────────────────────────────────────────────────
echo ""
if [ -n "${ARTIFACT_PATH}" ] && [ -f "${ARTIFACT_PATH}" ]; then
  ARTIFACT_NAME="$(basename "${ARTIFACT_PATH}")"
  cp "${ARTIFACT_PATH}" "${OUTPUT_DIR}/${ARTIFACT_NAME}"

  echo "══════════════════════════════════════════════════"
  echo "[OK]   Build succeeded!"
  echo "       Artifact : /dist/${ARTIFACT_NAME}"
  echo "       Size     : $(du -sh "${OUTPUT_DIR}/${ARTIFACT_NAME}" | cut -f1)"
  echo "══════════════════════════════════════════════════"
else
  echo "[ERROR] Build completed but no artifact found"
  echo "        Expected: *.${BUILD_TYPE} in ${ANDROID_DIR}"
  exit 1
fi
