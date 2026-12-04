/**
 * Publishes the public `.lia` npm packages.
 *
 * `@liatir/api` and `@liatir/cli` are released together at a single shared version. Keeping them
 * in lockstep is deliberate: the CLI builds plugins against the API's contract, so a plugin author
 * with mismatched versions of the two gets errors that are hard to attribute. One version number
 * across both makes "which versions go together?" unambiguous.
 *
 * Everything that carries the version number is rewritten before publishing — including the
 * dependency ranges in the `init` scaffold template, so a newly created plugin depends on the
 * versions that were just released rather than on whatever was current when the template was
 * last edited.
 *
 * Everything is built and published from a private checkout of the last commit, never from the
 * working tree. Unsaved work in progress, such as a feature another session is still building, can
 * then neither reach npm nor block a release, and `.gitattributes` gives the checkout LF line
 * endings whichever system publishes. 2.0.0 was published from a working tree and shipped
 * unfinished work. The checkout sits inside the repository so that its builds find the
 * repository's installed dependencies, and it is removed when the run ends.
 *
 * A dry run leaves the working tree untouched. A real run writes the published version into the
 * working tree's version files, to be committed.
 */
import { spawnSync } from "node:child_process";
import { readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { npmInvocation } from "./node-cli.mjs";

/** The scaffold template, whose pinned dependency ranges must follow the released version. */
const initCommandFile = "packages/liatir-cli/src/commands/init.ts";
/**
 * Publish order is dependency order: `@liatir/api` first, because a freshly published `@liatir/cli`
 * would otherwise briefly reference an API version that does not exist on the registry yet.
 */
const packages = [
  {
    label: "@liatir/api",
    dir: "packages/liatir-api",
  },
  {
    label: "@liatir/cli",
    dir: "packages/liatir-cli",
  },
];

const repoRoot = process.cwd();
const checkoutDir = join(repoRoot, ".liatir-publish");

function usage() {
  console.log(`Publish the .lia npm packages in dependency order.

Usage:
  npm run liatir:publish
  npm run liatir:publish -- --minor
  npm run liatir:publish -- --major
  npm run liatir:publish -- --version 1.10.0
  npm run liatir:publish -- --otp 123456
  npm run liatir:publish -- --tag next
  npm run liatir:publish:dry

Options:
  --patch          Bump patch version before publishing. This is the default.
  --minor          Bump minor version before publishing.
  --major          Bump major version before publishing.
  --bump <level>   Bump patch, minor, or major before publishing.
  --version <ver>  Set an explicit shared version. Must be greater than the current package versions.
  --otp <code>     One-time password required by npm 2FA.
  --tag <tag>      npm dist-tag to publish with. Defaults to npm's "latest".
  --dry-run        Build and pack without publishing. Nothing in the working tree changes.
  --help           Show this help.

Only the last commit is published; uncommitted changes are ignored.
`);
}

function git(args) {
  const result = spawnSync("git", args, { encoding: "utf8" });
  if (result.status !== 0) throw new Error(`git ${args.join(" ")} failed:\n${result.stderr}`);
  return result.stdout;
}

/** Removes the checkout, including one left behind by an interrupted run. */
function removeCheckout() {
  spawnSync("git", ["worktree", "remove", "--force", checkoutDir]);
  rmSync(checkoutDir, { recursive: true, force: true });
  git(["worktree", "prune"]);
}

function createCheckout() {
  removeCheckout();
  git(["worktree", "add", "--detach", checkoutDir, "HEAD"]);
  console.log(`Publishing the last commit, ${git(["rev-parse", "--short", "HEAD"]).trim()}, from ${checkoutDir}.`);
}

/**
 * Files the checkout no longer matches its commit on. A file whose only difference is its line
 * endings, as a build on Windows can leave, is not a change.
 */
function changedFiles() {
  const fields = git(["status", "--porcelain=v1", "-z", "--untracked-files=all"]).split("\0");
  const changes = [];
  for (let index = 0; index < fields.length; index += 1) {
    const entry = fields[index];
    if (!entry) continue;
    const code = entry.slice(0, 2);
    const file = entry.slice(3);
    // A rename or copy is followed by its original path, which is not an entry of its own.
    if (/[RC]/.test(code)) index += 1;
    const modifiedOnly = /^[ M]{2}$/.test(code);
    if (modifiedOnly && spawnSync("git", ["diff", "--quiet", "--ignore-cr-at-eol", "HEAD", "--", file]).status === 0) continue;
    changes.push(file);
  }
  return changes;
}

/** A stale committed browser bridge would otherwise ship output that no commit holds. */
function assertBridgeCommitted() {
  const changes = changedFiles();
  if (changes.length === 0) return;
  const shown = changes.slice(0, 20).map((file) => `  ${file}`).join("\n");
  throw new Error("Refusing to publish: regenerating the browser bridge changed committed files. " +
    `Run npm run browser-api:build in the repository and commit the result:\n${shown}`);
}

/** Runs npm with its output shown, throwing when it fails. */
function runNpmScript(args, cwd = process.cwd()) {
  const npm = npmInvocation(args);
  const result = spawnSync(npm.command, npm.args, { cwd, stdio: "inherit" });
  if (result.status !== 0) throw new Error(`npm ${args.join(" ")} failed in ${cwd}.`);
}

function readJson(filePath) {
  return JSON.parse(readFileSync(resolve(filePath), "utf8"));
}

function writeJson(filePath, value) {
  writeFileSync(resolve(filePath), `${JSON.stringify(value, null, 2)}\n`);
}

function readPackageJson(packageDir) {
  return readJson(resolve(packageDir, "package.json"));
}

function readPackageVersion(packageDir) {
  const pkg = readPackageJson(packageDir);
  return `${pkg.name}@${pkg.version}`;
}

function parseArgs(argv) {
  const options = {
    bump: "patch",
    bumpSet: false,
    dryRun: false,
    otp: undefined,
    tag: undefined,
    version: undefined,
  };

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    const [flag, inlineValue] = arg.includes("=") ? arg.split(/=(.*)/s, 2) : [arg, undefined];

    switch (flag) {
      case "--patch":
        setBump(options, "patch");
        break;
      case "--minor":
        setBump(options, "minor");
        break;
      case "--major":
        setBump(options, "major");
        break;
      case "--bump": {
        const value = inlineValue ?? argv[++i];
        if (!value) throw new Error("Missing value after --bump.");
        setBump(options, value);
        break;
      }
      case "--version":
        options.version = inlineValue ?? argv[++i];
        if (!options.version) throw new Error("Missing value after --version.");
        break;
      case "--dry-run":
        options.dryRun = true;
        break;
      case "--otp":
        options.otp = inlineValue ?? argv[++i];
        if (!options.otp) throw new Error("Missing value after --otp.");
        break;
      case "--tag":
        options.tag = inlineValue ?? argv[++i];
        if (!options.tag) throw new Error("Missing value after --tag.");
        break;
      case "--help":
      case "-h":
        usage();
        process.exit(0);
      default:
        throw new Error(`Unknown option: ${arg}`);
    }
  }

  if (options.version && options.bumpSet) {
    throw new Error("Use either --version or a bump flag, not both.");
  }
  if (options.version) {
    options.version = normalizeVersion(options.version);
  }
  delete options.bumpSet;
  return options;
}

function setBump(options, bump) {
  if (!["patch", "minor", "major"].includes(bump)) {
    throw new Error(`Invalid bump level "${bump}". Use patch, minor, or major.`);
  }
  if (options.bumpSet && options.bump !== bump) {
    throw new Error("Only one version bump level can be selected.");
  }
  options.bump = bump;
  options.bumpSet = true;
}

/**
 * Parses a strict `x.y.z` (a leading `v` is tolerated).
 *
 * Pre-release and build suffixes are rejected on purpose: these are public packages, and a
 * `1.0.0-rc1` published to the default tag would be installed by every plugin author.
 */
function parseVersion(version) {
  const match = String(version).trim().match(/^v?(\d+)\.(\d+)\.(\d+)$/);
  if (!match) {
    throw new Error(`Invalid version "${version}". Use a stable semver like 1.10.0.`);
  }
  return {
    major: Number(match[1]),
    minor: Number(match[2]),
    patch: Number(match[3]),
  };
}

function formatVersion(version) {
  return `${version.major}.${version.minor}.${version.patch}`;
}

function normalizeVersion(version) {
  return formatVersion(parseVersion(version));
}

function compareVersions(a, b) {
  const left = parseVersion(a);
  const right = parseVersion(b);
  for (const key of ["major", "minor", "patch"]) {
    if (left[key] > right[key]) return 1;
    if (left[key] < right[key]) return -1;
  }
  return 0;
}

function maxVersion(versions) {
  return versions.reduce((max, version) => compareVersions(version, max) > 0 ? version : max);
}

function bumpVersion(version, level) {
  const parsed = parseVersion(version);
  if (level === "major") return `${parsed.major + 1}.0.0`;
  if (level === "minor") return `${parsed.major}.${parsed.minor + 1}.0`;
  return `${parsed.major}.${parsed.minor}.${parsed.patch + 1}`;
}

/**
 * Sets the version in a package's package.json *and* its lockfile.
 *
 * The lockfile records the package's own version in two places — the top level and the `""` (root)
 * entry — and npm treats a lockfile that disagrees with package.json as out of date, so both must
 * be updated to keep the pair in sync.
 */
function updatePackageVersionFiles(packageInfo, version) {
  const packageJsonPath = resolve(packageInfo.dir, "package.json");
  const packageLockPath = resolve(packageInfo.dir, "package-lock.json");

  const packageJson = readJson(packageJsonPath);
  packageJson.version = version;
  writeJson(packageJsonPath, packageJson);

  const packageLock = readJson(packageLockPath);
  packageLock.version = version;
  if (packageLock.packages?.[""]) {
    packageLock.packages[""].version = version;
  }
  writeJson(packageLockPath, packageLock);
}

/**
 * Repoints the dependency ranges baked into the `lia init` scaffold at the version being
 * released, so a plugin created right after a release does not start life pinned to an older one.
 *
 * A targeted regex rather than a JSON edit, because the ranges live inside a TypeScript source
 * file as part of a template literal.
 */
function updateInitTemplateVersion(version) {
  const filePath = resolve(initCommandFile);
  let content = readFileSync(filePath, "utf8");
  content = content
    .replace(/("@liatir\/cli": "\^)\d+\.\d+\.\d+(")/, `$1${version}$2`)
    .replace(/("@liatir\/api": "\^)\d+\.\d+\.\d+(")/, `$1${version}$2`);
  writeFileSync(filePath, content);
}

/** Writes the version into every file that carries it, under the current directory. */
function writeVersion(version) {
  for (const packageInfo of packages) {
    updatePackageVersionFiles(packageInfo, version);
  }
  updateInitTemplateVersion(version);
}

/**
 * Decides the version to release and writes it everywhere.
 *
 * The baseline is the *highest* version across the packages, not the lowest and not one package's
 * in particular. That guarantees the new version is greater than every already-published one —
 * npm rejects republishing a version, so picking too low a baseline would fail mid-release with
 * one package already public.
 */
function prepareVersions(options) {
  const packageVersions = packages.map((packageInfo) => ({
    ...packageInfo,
    version: readPackageJson(resolve(packageInfo.dir)).version,
  }));
  const currentVersions = packageVersions.map((packageInfo) => normalizeVersion(packageInfo.version));
  const baseline = maxVersion(currentVersions);
  const targetVersion = options.version ?? bumpVersion(baseline, options.bump);

  if (compareVersions(targetVersion, baseline) <= 0) {
    throw new Error(
      `Target version ${targetVersion} must be greater than current package baseline ${baseline}.`
    );
  }

  // Drifted versions are recoverable — this release resynchronises them — but worth saying out
  // loud, since it means a previous release did not complete cleanly.
  const uniqueVersions = [...new Set(currentVersions)];
  if (uniqueVersions.length > 1) {
    console.warn(
      `Package versions were not in sync (${uniqueVersions.join(", ")}). ` +
      `Using ${baseline} as the baseline.`
    );
  }

  writeVersion(targetVersion);
  console.log(`Prepared @liatir packages at version ${targetVersion}.`);
  return targetVersion;
}

/** Publishes one package. Throws on failure so the caller can stop before the next one. */
function publishPackage(packageInfo, options) {
  const packageDir = resolve(packageInfo.dir);
  const packageVersion = readPackageVersion(packageDir);
  const args = ["publish", "--access", "public"];
  // A dedicated cache directory keeps a publish from being disturbed by (or disturbing) whatever
  // state the developer's default npm cache is in.
  const npmCache = process.env.LIATIR_NPM_CACHE ?? join(tmpdir(), "liatir-npm-cache");

  if (options.dryRun) args.push("--dry-run");
  if (options.tag) args.push("--tag", options.tag);
  if (options.otp) args.push("--otp", options.otp);

  // npm reads the manifest before `prepublishOnly` builds. In a fresh checkout it finds no bin file
  // yet, warns, and may drop `bin` from the published metadata, which would leave no `lia` command.
  if (readPackageJson(packageDir).bin) runNpmScript(["run", "build"], packageDir);

  console.log(`\nPublishing ${packageVersion} from ${packageInfo.dir}`);
  const npm = npmInvocation(args);
  const result = spawnSync(npm.command, npm.args, {
    cwd: packageDir,
    stdio: "inherit",
    env: {
      ...process.env,
      npm_config_cache: npmCache,
      NPM_CONFIG_CACHE: npmCache,
    },
  });

  if (result.status !== 0) {
    const error = new Error(`Failed to publish ${packageInfo.label}. Stopping before the next package.`);
    // Carried through to process.exitCode so CI sees npm's real status.
    error.exitCode = result.status ?? 1;
    throw error;
  }
}

const options = parseArgs(process.argv.slice(2));
let version;
let published = false;

if (options.dryRun) {
  console.log("Running npm publish in dry-run mode.");
}

try {
  createCheckout();
  process.chdir(checkoutDir);
  // The CLI's build tools at the versions its lockfile pins; everything else resolves from the
  // repository's own node_modules, one level up.
  runNpmScript(["ci", "--no-audit", "--no-fund"], resolve("packages/liatir-cli"));
  // The browser bridge that `@liatir/api` ships.
  runNpmScript(["run", "browser-api:build"]);
  assertBridgeCommitted();
  version = prepareVersions(options);

  // Sequential, and aborting on the first failure. Publishing is irreversible, so if `@liatir/api`
  // fails there is no point pushing a CLI that would depend on a version nobody can install.
  for (const packageInfo of packages) {
    publishPackage(packageInfo, options);
    published = !options.dryRun;
  }
} catch (error) {
  console.error(`\n${error instanceof Error ? error.message : String(error)}`);
  process.exitCode = error?.exitCode ?? 1;
} finally {
  process.chdir(repoRoot);
  // Whatever reached npm is recorded first, even when a later package failed, so that a failing
  // cleanup cannot lose it.
  if (published) {
    writeVersion(version);
    console.log(`\nWrote ${version} into the version files of the working tree. Commit them.`);
  }
  removeCheckout();
}

console.log("\nDone.");
