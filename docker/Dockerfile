# rn-build-runtime — Android Build Environment
# Ubuntu 22.04 + OpenJDK 17 + Android SDK + Node.js 20 + Gradle
# Produces APK/AAB artifacts from Expo managed-workflow projects

FROM ubuntu:22.04

LABEL org.opencontainers.image.title="rn-build-runtime-android"
LABEL org.opencontainers.image.description="Dockerized Android build runtime for Expo projects"
LABEL org.opencontainers.image.version="1.0.0"

# ── Avoid interactive prompts ─────────────────────────────────────────────────
ENV DEBIAN_FRONTEND=noninteractive
ENV TZ=UTC

# ── Java & system dependencies ────────────────────────────────────────────────
RUN apt-get update && apt-get install -y --no-install-recommends \
    openjdk-17-jdk-headless \
    curl \
    wget \
    unzip \
    git \
    ca-certificates \
    gnupg \
    build-essential \
    && rm -rf /var/lib/apt/lists/*

ENV JAVA_HOME=/usr/lib/jvm/java-17-openjdk-amd64
ENV PATH="${JAVA_HOME}/bin:${PATH}"

# ── Node.js 20 ────────────────────────────────────────────────────────────────
RUN curl -fsSL https://deb.nodesource.com/setup_20.x | bash - \
    && apt-get install -y nodejs \
    && rm -rf /var/lib/apt/lists/*

# ── Android SDK ───────────────────────────────────────────────────────────────
ENV ANDROID_SDK_ROOT=/opt/android-sdk
ENV ANDROID_HOME=${ANDROID_SDK_ROOT}
ENV PATH="${ANDROID_SDK_ROOT}/cmdline-tools/latest/bin:${ANDROID_SDK_ROOT}/platform-tools:${ANDROID_SDK_ROOT}/build-tools/34.0.0:${PATH}"

ARG CMDLINE_TOOLS_VERSION=11076708
RUN mkdir -p "${ANDROID_SDK_ROOT}/cmdline-tools" \
    && wget -q "https://dl.google.com/android/repository/commandlinetools-linux-${CMDLINE_TOOLS_VERSION}_latest.zip" \
         -O /tmp/cmdline-tools.zip \
    && unzip -q /tmp/cmdline-tools.zip -d /tmp/cmdtools \
    && mv /tmp/cmdtools/cmdline-tools "${ANDROID_SDK_ROOT}/cmdline-tools/latest" \
    && rm -rf /tmp/cmdline-tools.zip /tmp/cmdtools

# Accept licenses and install SDK components
RUN yes | sdkmanager --licenses > /dev/null 2>&1 || true
RUN sdkmanager \
    "platform-tools" \
    "build-tools;34.0.0" \
    "platforms;android-34" \
    "ndk;25.2.9519653"

ENV ANDROID_NDK_HOME=${ANDROID_SDK_ROOT}/ndk/25.2.9519653

# ── Gradle ────────────────────────────────────────────────────────────────────
ARG GRADLE_VERSION=8.6
ENV GRADLE_HOME=/opt/gradle-${GRADLE_VERSION}
ENV PATH="${GRADLE_HOME}/bin:${PATH}"

RUN wget -q "https://services.gradle.org/distributions/gradle-${GRADLE_VERSION}-bin.zip" \
         -O /tmp/gradle.zip \
    && unzip -q /tmp/gradle.zip -d /opt \
    && rm /tmp/gradle.zip

# ── npm global tools ──────────────────────────────────────────────────────────
RUN npm install -g expo-cli @expo/ngrok eas-cli --ignore-scripts 2>/dev/null || true

# ── Build script ──────────────────────────────────────────────────────────────
RUN mkdir -p /scripts /dist
COPY scripts/build-android.sh /scripts/build-android.sh
RUN chmod +x /scripts/build-android.sh

# ── Working directory ─────────────────────────────────────────────────────────
WORKDIR /workspace

# Gradle user home cache — mounted by the runner for caching
ENV GRADLE_USER_HOME=/gradle-cache

ENTRYPOINT ["/scripts/build-android.sh"]
