#!/usr/bin/env node
/**
 * `lia` — the CLI plugin authors use to scaffold, run and package `.lia` plugins.
 *
 * It is not named `liatir` because that command is the desktop app itself (see
 * .context/decisions/headless-cli-linux-only.md).
 *
 * Entry point only: it does nothing but dispatch to the command modules, each of which owns its
 * own argument parsing. Unrecognised input (including no command at all) prints the help text
 * rather than erroring, since that is what a user typing `lia` expects to see.
 */
import { init } from "./commands/init.js";
import { dev } from "./commands/dev.js";
import { build } from "./commands/build.js";
import { update } from "./commands/update.js";
import { version } from "./commands/version.js";
import { keygen } from "./commands/keygen.js";

// argv[0] is node, argv[1] is this script; the command and its arguments follow.
const [, , command, ...rest] = process.argv;

async function main() {
  switch (command) {
    case "init": {
      await init(rest);
      break;
    }
    case "dev":
      await dev(rest);
      break;
    case "build":
      await build();
      break;
    case "update":
      await update(rest);
      break;
    case "keygen":
      await keygen(rest);
      break;
    case "version":
    case "-v":
    case "--version":
      await version();
      break;
    default:
      console.log(`lia — develop and build .lia plugins & custom tools

Usage:
  lia init [name]          Scaffold a .lia plugin or WASM plugin interactively
  lia init <name> --yes    Use recommended defaults without prompts
  lia init <name> --wasm   Scaffold a WASM Rust .lia tool
  lia init <name> --r      Scaffold an R .lia plugin
  lia init <name> --native Scaffold a Native Rust .lia plugin
  lia init <name> --native --cpp  Scaffold a Native C++ .lia plugin
  lia init <name> --wasm --cpp    Scaffold a WASM C++ .lia plugin
  lia init <name> --python Scaffold a Python .lia plugin
  lia init <name> --js     Scaffold a JavaScript Node .lia plugin
  lia dev                  Open a temporary Liatir Dev Runner session
  lia dev --input '{"text":"hello"}'
  lia dev --input-file inputs.json
  lia build                Bundle and package as <name>.lia (signs it if you have a key)
  lia keygen               Create an Ed25519 signing key for your plugins
  lia update               Update @liatir/cli and @liatir/api in a Node .lia plugin project
  lia -v                   Print the CLI version (and @liatir/api version if installed)
`);
  }
}

// Plugin authors are the audience here, so a failure prints just the message — no stack trace,
// which would bury the actual problem in noise. The non-zero exit keeps scripts and CI honest.
main().catch((e) => {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
});
