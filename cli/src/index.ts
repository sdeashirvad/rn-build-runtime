#!/usr/bin/env node
import { Command } from "commander";
import chalk from "chalk";
import { buildCommand } from "./commands/build";

const program = new Command();

program
  .name("rn-build-runtime")
  .description("Local-first React Native Android build runtime")
  .version("1.0.0");

program
  .command("build")
  .description("Build an Android APK or AAB from an Expo managed-workflow project")
  .option("-t, --type <type>", "Build type: apk or aab", "apk")
  .option("-o, --output <dir>", "Output directory for the artifact", "dist")
  .option("--no-browser", "Do not open browser dashboard automatically")
  .action(async (opts) => {
    const buildType = opts.type === "aab" ? "aab" : "apk";
    await buildCommand({
      type: buildType,
      output: opts.output,
      noBrowser: !opts.browser,
    });
  });

program.addHelpText(
  "after",
  `
${chalk.bold("Examples:")}
  ${chalk.cyan("npx rn-build-runtime build")}            Build APK in ./dist
  ${chalk.cyan("npx rn-build-runtime build --type aab")} Build AAB in ./dist
  ${chalk.cyan("npx rn-build-runtime build -o ./output")} Custom output directory
`
);

program.parse(process.argv);
