/**
 * Error Analyzer
 *
 * Analyses build failure output and produces structured,
 * actionable diagnostic reports.
 */

import chalk from "chalk";

export interface DiagnosticReport {
  category: DiagnosticCategory;
  title: string;
  description: string;
  suggestion: string;
  raw: string[];
}

export type DiagnosticCategory =
  | "sdk_mismatch"
  | "gradle_error"
  | "dependency_missing"
  | "signing_error"
  | "prebuild_error"
  | "network_error"
  | "out_of_memory"
  | "permission_error"
  | "unknown";

interface DiagnosticPattern {
  pattern: RegExp;
  category: DiagnosticCategory;
  title: string;
  description: (match: RegExpMatchArray, lines: string[]) => string;
  suggestion: string;
}

const PATTERNS: DiagnosticPattern[] = [
  {
    pattern: /Could not resolve com\.android\.tools\.build:gradle:([^\s]+)/i,
    category: "sdk_mismatch",
    title: "Gradle Plugin Version Mismatch",
    description: (m) =>
      `The Android Gradle Plugin version ${m[1]} could not be resolved. ` +
      `This usually means the Gradle version is incompatible with the plugin.`,
    suggestion:
      "Run with --auto-version or ensure your Expo SDK version matches the runtime. " +
      "Check docs/compatibility.md for supported version combinations.",
  },
  {
    pattern: /Unsupported class file major version (\d+)/i,
    category: "sdk_mismatch",
    title: "JDK Version Mismatch",
    description: (m) =>
      `Class file major version ${m[1]} requires a newer JDK. ` +
      `Your project may require JDK 17+ but an older version is in use.`,
    suggestion:
      "Ensure the Expo SDK version is correctly detected. The runtime selector will pick JDK 17 " +
      "automatically for SDK 48+.",
  },
  {
    pattern: /FAILURE: Build failed with an exception/i,
    category: "gradle_error",
    title: "Gradle Build Failed",
    description: (_m, lines) => {
      const causeIdx = lines.findIndex((l) => l.includes("* What went wrong:"));
      if (causeIdx !== -1) {
        return lines
          .slice(causeIdx + 1, causeIdx + 6)
          .join(" ")
          .trim();
      }
      return "Gradle encountered an unrecoverable build error.";
    },
    suggestion:
      "Check the full log output above for the specific Gradle task that failed. " +
      "Common causes: missing SDK components, incompatible plugin versions, or native dependency issues.",
  },
  {
    pattern: /Could not find ([^\s]+)\./i,
    category: "dependency_missing",
    title: "Missing Dependency",
    description: (m) => `Could not resolve dependency: ${m[1]}`,
    suggestion:
      "Ensure all npm packages are installed and expo prebuild has been run. " +
      "Try removing node_modules and re-running npm install.",
  },
  {
    pattern: /No key with alias/i,
    category: "signing_error",
    title: "Keystore Alias Not Found",
    description: () => "The specified keystore alias does not exist in the provided keystore.",
    suggestion:
      "Verify --keystore-alias matches an alias in your JKS file. " +
      "Run: keytool -list -keystore <your.jks> to list available aliases.",
  },
  {
    pattern: /Keystore was tampered with, or password was incorrect/i,
    category: "signing_error",
    title: "Keystore Password Incorrect",
    description: () => "The keystore password or key password is incorrect.",
    suggestion:
      "Double-check --keystore-pass and --key-pass match the credentials used to create the keystore.",
  },
  {
    pattern: /java\.lang\.OutOfMemoryError/i,
    category: "out_of_memory",
    title: "Out of Memory",
    description: () => "The JVM ran out of heap memory during the build.",
    suggestion:
      "Increase Docker memory allocation in Docker Desktop settings (recommended: 6GB+). " +
      "Gradle daemons are disabled in this runtime by default to reduce memory pressure.",
  },
  {
    pattern: /Connection refused|Unable to connect|network/i,
    category: "network_error",
    title: "Network Error During Build",
    description: () => "A network request failed during the build.",
    suggestion:
      "Check Docker network settings. Gradle may be attempting to download dependencies. " +
      "Ensure your Docker container has internet access.",
  },
  {
    pattern: /Permission denied|EACCES|EPERM/i,
    category: "permission_error",
    title: "File Permission Error",
    description: () => "The build encountered a file permission error.",
    suggestion:
      "Ensure the project directory is readable by Docker. " +
      "On macOS/Linux: check that Docker Desktop has access to the project folder.",
  },
  {
    pattern: /expo prebuild|Expo project/i,
    category: "prebuild_error",
    title: "Expo Prebuild Error",
    description: () => "expo prebuild encountered an error generating the native project.",
    suggestion:
      "Try running `npx expo prebuild --clean --platform android` manually in your project " +
      "to diagnose the issue before using rn-build-runtime.",
  },
];

export function analyzeError(logLines: string[]): DiagnosticReport | null {
  const fullText = logLines.join("\n");

  for (const pattern of PATTERNS) {
    const match = fullText.match(pattern.pattern);
    if (match) {
      return {
        category: pattern.category,
        title: pattern.title,
        description: pattern.description(match, logLines),
        suggestion: pattern.suggestion,
        raw: logLines.slice(-30), // last 30 lines of context
      };
    }
  }

  return null;
}

export function formatDiagnosticReport(report: DiagnosticReport): string {
  const lines: string[] = [
    "",
    chalk.bold.red("  ✗ Build Diagnostic Report"),
    chalk.dim("  ─────────────────────────────────────────────"),
    `  ${chalk.bold("Category:")}   ${chalk.yellow(report.category.replace(/_/g, " "))}`,
    `  ${chalk.bold("Problem:")}    ${chalk.red(report.title)}`,
    "",
    `  ${chalk.bold("Details:")}`,
    `  ${report.description}`,
    "",
    `  ${chalk.bold("Suggestion:")}`,
    `  ${chalk.cyan(report.suggestion)}`,
    chalk.dim("  ─────────────────────────────────────────────"),
    "",
  ];
  return lines.join("\n");
}
