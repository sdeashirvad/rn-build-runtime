#!/usr/bin/env node
import { Command } from "commander";
import chalk from "chalk";
import { buildCommand } from "./commands/build";
import { doctorCommand } from "./commands/doctor";

const program = new Command();

program
  .name("rn-build-runtime")
  .description(
    chalk.bold("Self-hostable Android build runtime for Expo apps") +
    "\n\n  Generate APK/AAB artifacts without installing Android Studio.\n" +
    "  Runs your build inside a reproducible Docker environment."
  )
  .version("1.0.0", "-v, --version", "Show runtime version")
  .helpOption("-h, --help", "Display help")
  .addHelpText("after", `
${chalk.bold("Examples:")}
  ${chalk.cyan("rn-build-runtime build")}
  ${chalk.cyan("rn-build-runtime build --type aab")}
  ${chalk.cyan("rn-build-runtime build --profile production")}
  ${chalk.cyan("rn-build-runtime build --auto-version")}
  ${chalk.cyan("rn-build-runtime build --keystore ./release-key.jks")}
  ${chalk.cyan("rn-build-runtime doctor")}

${chalk.bold("Documentation:")}
  ${chalk.dim("https://github.com/yourname/rn-build-runtime")}
`);

// ── build ──────────────────────────────────────────────────────────────────
program
  .command("build")
  .description("Build Android APK/AAB for an Expo managed-workflow project")
  .option(
    "-t, --type <type>",
    "Build artifact type: " + chalk.bold("apk") + " | " + chalk.bold("aab"),
    "apk"
  )
  .option(
    "--profile <profile>",
    "eas.json build profile to use",
    "default"
  )
  .option(
    "--keystore <path>",
    "Path to release JKS keystore for signed builds"
  )
  .option(
    "--keystore-alias <alias>",
    "Key alias inside the keystore",
    "release"
  )
  .option(
    "--keystore-pass <password>",
    "Keystore store password"
  )
  .option(
    "--key-pass <password>",
    "Key password (defaults to --keystore-pass)"
  )
  .option(
    "--auto-version",
    "Automatically increment versionCode in app.json before building"
  )
  .option(
    "-o, --output <dir>",
    "Output directory for the artifact",
    "dist"
  )
  .option(
    "--no-browser",
    "Do not open dashboard in browser automatically"
  )
  .addHelpText("before", `
${chalk.bold("rn-build-runtime build")}

Build Android APK or AAB from an Expo managed-workflow project.
Run from your Expo project root directory.
`)
  .addHelpText("after", `
${chalk.bold("Examples:")}
  ${chalk.cyan("rn-build-runtime build")}
  ${chalk.cyan("rn-build-runtime build --type aab")}
  ${chalk.cyan("rn-build-runtime build --profile production")}
  ${chalk.cyan("rn-build-runtime build --auto-version")}
  ${chalk.cyan("rn-build-runtime build --keystore ./release-key.jks --keystore-alias release --keystore-pass mypassword")}
  ${chalk.cyan("rn-build-runtime build -o ./artifacts")}
  ${chalk.cyan("rn-build-runtime build --type aab --profile production --auto-version")}

${chalk.bold("eas.json profile support:")}
  If your project has an eas.json, the --profile flag selects a build profile.
  Build type and env vars are resolved from the profile automatically.
  CLI flags override eas.json values.

${chalk.bold("Signing:")}
  To produce a signed release build:
    1. Generate a keystore: ${chalk.dim("keytool -genkeypair -v -keystore release.jks -keyalg RSA -keysize 2048 -validity 10000 -alias release")}
    2. Pass it to the build: ${chalk.dim("rn-build-runtime build --keystore ./release.jks --keystore-alias release --keystore-pass <password>")}
`)
  .action(async (opts) => {
    const buildType = opts.type === "aab" ? "aab" : "apk";
    await buildCommand({
      type: buildType,
      profile: opts.profile ?? "default",
      output: opts.output ?? "dist",
      noBrowser: !opts.browser,
      keystore: opts.keystore,
      keystoreAlias: opts.keystoreAlias,
      keystorePass: opts.keystorePass,
      keyPass: opts.keyPass,
      autoVersion: opts.autoVersion ?? false,
    });
  });

// ── doctor ─────────────────────────────────────────────────────────────────
program
  .command("doctor")
  .description("Validate local environment and Expo project before building")
  .addHelpText("before", `
${chalk.bold("rn-build-runtime doctor")}

Check your local environment and Expo project configuration.
No build is started — this is purely diagnostic.
`)
  .addHelpText("after", `
${chalk.bold("Checks performed:")}
  • Docker installed
  • Docker daemon running
  • Expo app detected
  • app.json / eas.json parsed
  • Runtime resolved from Expo SDK version
  • Package compatibility hints
`)
  .action(async () => {
    await doctorCommand();
  });

program.parse(process.argv);
