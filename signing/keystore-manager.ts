/**
 * Keystore Manager
 *
 * Handles local JKS keystore validation and Docker volume mounting
 * for signed APK/AAB generation.
 *
 * Supports local keystores only — no remote credential management.
 */

import * as fs from "fs";
import * as path from "path";
import chalk from "chalk";
import { logBus } from "../cli/src/lib/log-bus";

export interface KeystoreConfig {
  keystorePath: string;
  keystoreAlias: string;
  keystorePass: string;
  keyPass: string;
}

export interface KeystoreValidation {
  valid: boolean;
  errors: string[];
  absolutePath: string | null;
}

export function validateKeystore(config: KeystoreConfig): KeystoreValidation {
  const errors: string[] = [];
  const absolutePath = path.resolve(config.keystorePath);

  if (!fs.existsSync(absolutePath)) {
    errors.push(`Keystore file not found: ${absolutePath}`);
  } else {
    const stat = fs.statSync(absolutePath);
    if (!stat.isFile()) {
      errors.push(`Keystore path is not a file: ${absolutePath}`);
    }
    if (stat.size === 0) {
      errors.push(`Keystore file is empty: ${absolutePath}`);
    }
  }

  if (!config.keystoreAlias || config.keystoreAlias.trim() === "") {
    errors.push("Keystore alias (--keystore-alias) is required when using a keystore");
  }

  if (!config.keystorePass || config.keystorePass.trim() === "") {
    errors.push("Keystore password (--keystore-pass) is required when using a keystore");
  }

  return {
    valid: errors.length === 0,
    errors,
    absolutePath: errors.length === 0 ? absolutePath : null,
  };
}

/**
 * Returns Docker flags for mounting and passing keystore to the container.
 * Credentials are passed as env vars — never written to disk in the container.
 */
export function getKeystoreDockerFlags(config: KeystoreConfig): {
  volumes: string[];
  env: Record<string, string>;
} {
  const absolutePath = path.resolve(config.keystorePath);
  const containerPath = "/signing/release.jks";

  return {
    volumes: [`${absolutePath}:${containerPath}:ro`],
    env: {
      SIGNING_ENABLED: "true",
      KEYSTORE_PATH: containerPath,
      KEYSTORE_ALIAS: config.keystoreAlias,
      KEYSTORE_PASS: config.keystorePass,
      KEY_PASS: config.keyPass || config.keystorePass,
    },
  };
}

export function logKeystoreStatus(signing: boolean, keystorePath?: string) {
  if (signing && keystorePath) {
    const name = path.basename(keystorePath);
    logBus.push("success", `✓ Signing enabled — keystore: ${name}`);
    console.log(chalk.green(`  ✓ Signing enabled`));
    console.log(chalk.dim(`    Keystore: ${keystorePath}`));
  } else {
    logBus.push("info", "Signing disabled — producing unsigned artifact");
    console.log(chalk.dim("  ○ Signing disabled (unsigned artifact)"));
  }
}
