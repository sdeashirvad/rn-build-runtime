#!/usr/bin/env bash
# ──────────────────────────────────────────────────────────────────────────────
# rn-build-runtime — Android Build Script v2
# Runs inside the Docker container.
#
# Mounts:   /workspace   (Expo project, read-write)
#           /dist        (artifact output)
#           /signing     (optional keystore, read-only)
#
# Env (core):
#   BUILD_TYPE=apk|aab          (default: apk)
#   SIGNING_ENABLED=true|false
#   KEYSTORE_PATH               (path inside container)
#   KEYSTORE_ALIAS
#   KEYSTORE_PASS
#   KEY_PASS
#   AUTO_VERSION_CODE           (optional — already written to app.json by CLI)
#
# Env (runtime spec — injected by runtime-selector):
#   RUNTIME_JDK, RUNTIME_ANDROID_SDK, RUNTIME_BUILD_TOOLS
#   RUNTIME_GRADLE, RUNTIME_MIN_SDK, RUNTIME_TARGET_SDK, RUNTIME_COMPILE_SDK
# ──────────────────────────────────────────────────────────────────────────────
set -euo pipefail

BUILD_TYPE="${BUILD_TYPE:-apk}"
SIGNING_ENABLED="${SIGNING_ENABLED:-false}"
WORKSPACE="/workspace"
OUTPUT_DIR="/dist"
ANDROID_DIR="${WORKSPACE}/android"

# Runtime spec (with sane defaults if not injected)
JDK="${RUNTIME_JDK:-17}"
ANDROID_SDK="${RUNTIME_ANDROID_SDK:-34}"
BUILD_TOOLS="${RUNTIME_BUILD_TOOLS:-34.0.0}"
GRADLE_VER="${RUNTIME_GRADLE:-8.6}"
MIN_SDK="${RUNTIME_MIN_SDK:-24}"
TARGET_SDK="${RUNTIME_TARGET_SDK:-34}"
COMPILE_SDK="${RUNTIME_COMPILE_SDK:-35}"

print_banner() {
  echo ""
  echo "══════════════════════════════════════════════════════════════"
  echo "  rn-build-runtime — Android Build"
  echo "  Build type  : ${BUILD_TYPE^^}"
  echo "  Signing     : ${SIGNING_ENABLED}"
  echo "  JDK         : ${JDK}"
  echo "  Android SDK : ${ANDROID_SDK} (target ${TARGET_SDK}, compile ${COMPILE_SDK})"
  echo "  Build tools : ${BUILD_TOOLS}"
  echo "  Gradle      : ${GRADLE_VER}"
  echo "  Node        : $(node --version 2>/dev/null || echo 'n/a')"
  echo "  Java        : $(java -version 2>&1 | head -1)"
  echo "══════════════════════════════════════════════════════════════"
  echo ""
}

# ── 1. Validate workspace ─────────────────────────────────────────────────────
validate_workspace() {
  if [ ! -f "${WORKSPACE}/package.json" ]; then
    echo "[ERROR] No package.json found in /workspace"
    echo "        Ensure your Expo project root is mounted to /workspace"
    exit 1
  fi

  local project_name
  project_name=$(node -p "try{require('${WORKSPACE}/package.json').name}catch(e){'unknown'}" 2>/dev/null || echo "unknown")
  echo "[INFO] Project: ${project_name}"
  echo "[INFO] Workspace: ${WORKSPACE}"
}

# ── 2. Install npm dependencies ───────────────────────────────────────────────
install_deps() {
  echo ""
  echo "[INFO] Installing npm dependencies..."
  cd "${WORKSPACE}"

  if [ -f "yarn.lock" ]; then
    npm install -g yarn --silent 2>&1 | tail -1
    yarn install --frozen-lockfile --non-interactive 2>&1
  elif [ -f "pnpm-lock.yaml" ]; then
    npm install -g pnpm --silent 2>&1 | tail -1
    pnpm install --frozen-lockfile 2>&1
  else
    npm install --legacy-peer-deps 2>&1
  fi

  echo "[OK]   Dependencies installed"
}

# ── 3. Expo prebuild ──────────────────────────────────────────────────────────
run_prebuild() {
  echo ""
  echo "[INFO] Running expo prebuild..."
  cd "${WORKSPACE}"

  # Use locally installed expo CLI to avoid version conflicts
  local expo_bin=""
  if [ -f "node_modules/.bin/expo" ]; then
    expo_bin="node_modules/.bin/expo"
  elif command -v expo &>/dev/null; then
    expo_bin="expo"
  else
    npm install -g expo-cli --silent 2>&1 | tail -2
    expo_bin="expo"
  fi

  ${expo_bin} prebuild --platform android --non-interactive 2>&1 || {
    echo "[WARN] expo prebuild exited non-zero — attempting to continue"
  }

  echo "[OK]   Prebuild complete"
}

# ── 4. Validate android directory ─────────────────────────────────────────────
validate_android_dir() {
  if [ ! -d "${ANDROID_DIR}" ]; then
    echo "[ERROR] No android/ directory found after prebuild"
    echo "        Ensure your Expo project supports the Android platform"
    exit 1
  fi
  echo "[INFO] Android project found at ${ANDROID_DIR}"
}

# ── 5. Patch signing config ───────────────────────────────────────────────────
patch_signing() {
  if [ "${SIGNING_ENABLED}" != "true" ]; then
    echo "[INFO] Signing disabled — producing unsigned artifact"
    return 0
  fi

  if [ -z "${KEYSTORE_PATH:-}" ]; then
    echo "[WARN] SIGNING_ENABLED=true but KEYSTORE_PATH not set — skipping signing"
    return 0
  fi

  if [ ! -f "${KEYSTORE_PATH}" ]; then
    echo "[ERROR] Keystore not found at ${KEYSTORE_PATH}"
    exit 1
  fi

  echo "[INFO] Configuring release signing..."

  # Write gradle.properties signing config
  # This avoids modifying build.gradle directly and is idempotent
  local props_file="${ANDROID_DIR}/gradle.properties"

  # Remove any previous signing entries
  grep -v "^SIGNING_" "${props_file}" > /tmp/gradle.properties.tmp 2>/dev/null || true
  mv /tmp/gradle.properties.tmp "${props_file}"

  cat >> "${props_file}" << EOF

# rn-build-runtime signing config (injected at build time)
SIGNING_STORE_FILE=${KEYSTORE_PATH}
SIGNING_STORE_PASSWORD=${KEYSTORE_PASS}
SIGNING_KEY_ALIAS=${KEYSTORE_ALIAS}
SIGNING_KEY_PASSWORD=${KEY_PASS:-${KEYSTORE_PASS}}
EOF

  # Patch android/app/build.gradle to use signing config from gradle.properties
  local build_gradle="${ANDROID_DIR}/app/build.gradle"

  # Only inject if not already present
  if ! grep -q "SIGNING_STORE_FILE" "${build_gradle}" 2>/dev/null; then
    cat >> "${build_gradle}" << 'GRADLE_EOF'

// rn-build-runtime: release signing config
android {
    signingConfigs {
        release {
            storeFile file(SIGNING_STORE_FILE)
            storePassword SIGNING_STORE_PASSWORD
            keyAlias SIGNING_KEY_ALIAS
            keyPassword SIGNING_KEY_PASSWORD
        }
    }
    buildTypes {
        release {
            signingConfig signingConfigs.release
        }
    }
}
GRADLE_EOF
    echo "[OK]   Signing config injected into build.gradle"
  else
    echo "[INFO] Signing config already present in build.gradle"
  fi
}

# ── 6. Run Gradle ─────────────────────────────────────────────────────────────
run_gradle() {
  echo ""
  cd "${ANDROID_DIR}"
  chmod +x gradlew 2>/dev/null || true

  local gradle_task
  if [ "${BUILD_TYPE}" = "aab" ]; then
    gradle_task="bundleRelease"
    echo "[INFO] Building AAB (Android App Bundle)..."
  else
    gradle_task="assembleRelease"
    echo "[INFO] Building APK..."
  fi

  ./gradlew "${gradle_task}" \
    --no-daemon \
    --stacktrace \
    -Pandroid.suppressUnsupportedOptionWarnings=true \
    2>&1

  echo "[OK]   Gradle build completed"
}

# ── 7. Copy artifact ──────────────────────────────────────────────────────────
copy_artifact() {
  echo ""
  local ext
  [ "${BUILD_TYPE}" = "aab" ] && ext=".aab" || ext=".apk"

  local artifact_path
  artifact_path=$(find "${ANDROID_DIR}" -name "*${ext}" \
    -not -path "*/intermediates/*" \
    -not -path "*/incremental/*" | head -1)

  if [ -n "${artifact_path}" ] && [ -f "${artifact_path}" ]; then
    local artifact_name
    artifact_name="$(basename "${artifact_path}")"
    cp "${artifact_path}" "${OUTPUT_DIR}/${artifact_name}"

    local size
    size=$(du -sh "${OUTPUT_DIR}/${artifact_name}" | cut -f1)

    echo "══════════════════════════════════════════════════════════════"
    echo "[OK]   Build succeeded!"
    echo "       Artifact : /dist/${artifact_name}"
    echo "       Size     : ${size}"
    echo "       Signed   : ${SIGNING_ENABLED}"
    echo "══════════════════════════════════════════════════════════════"
  else
    echo "[ERROR] Build completed but no ${ext} artifact found"
    echo "        Searched in: ${ANDROID_DIR}"
    exit 1
  fi
}

# ── Main ──────────────────────────────────────────────────────────────────────
main() {
  print_banner
  validate_workspace
  install_deps
  run_prebuild
  validate_android_dir
  patch_signing
  run_gradle
  copy_artifact
}

main "$@"
