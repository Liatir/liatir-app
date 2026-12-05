# Linux package archive: `apt install liatir`, `dnf install liatir`, `zypper install liatir`

Decided 2026-12-05 by the owner, for servers that use the [command line](./headless-cli-linux-only.md).

## Decision

- **Liatir publishes its own signed package archive** at `https://updates.liatir.com`, in the R2
  bucket `liatir-updates` that already serves the desktop update feed: an apt repository under
  `apt/` and an rpm-md repository under `rpm/`, signed with one OpenPGP key, `liatir.asc`.
- **A machine adds it once, with one file**, then installs and updates with its own package
  manager:
  - Debian and Ubuntu: `apt/liatir.sources` into `/etc/apt/sources.list.d/`, then
    `sudo apt install liatir`. The key is embedded in the file (`Signed-By`, apt 2.4 and later,
    which every distribution with WebKitGTK 4.1 has), so there is no key to fetch separately.
  - Fedora and RHEL: `rpm/liatir.repo` into `/etc/yum.repos.d/`, then `sudo dnf install liatir`.
  - openSUSE: `sudo zypper addrepo https://updates.liatir.com/rpm/liatir.repo`, then
    `sudo zypper install liatir`.
  - Other distributions use the AppImage.

  This also gives `.deb` and `.rpm` installations their updates, which the
  [distribution decision](./desktop-distribution-channel.md) assigned to the package manager while
  no archive existed for it to read.
- **The archive holds the current version only.** `scripts/linux-package-archive.mjs` rebuilds it
  from one release's `.deb` and `.rpm`, so nothing is read back from the live archive or merged.
  Earlier versions' packages stay in the bucket; the indexes stop naming them.
- **Built by the release workflow, published by hand.** The Linux job of
  `desktop-release-build.yml` signs the `.rpm` in place and builds the archive as the
  `liatir-<version>-linux-archive` artifact, with the secret `LINUX_ARCHIVE_SIGNING_KEY` (armored,
  RSA 4096, no passphrase; GitHub's secret store protects it, as it does the updater key).
  `scripts/publish-linux-package-archive.mjs --publish` uploads it with `wrangler` after the
  release is public, packages before the indexes that name them, and reads every file back. It
  refuses an archive built for a test, whose files point at localhost.
- **Tested before it exists.** `.github/workflows/command-line.yml` builds the archive from test
  packages with a key made for the run, serves it on localhost, and installs from it exactly as
  above: apt on Ubuntu, then the command-line suite; dnf on Fedora and zypper on openSUSE in
  containers, each then making Liatir install Xvfb with that package manager and start.

The package is named `liatir` in both formats: Tauri kebab-cases the product name for the package,
and keeps "Liatir" only in the file names.

## Rejected

- **Ubuntu's or Debian's own archive**, the only way to `apt install liatir` with no setup at all:
  months of review under packaging rules a bundled WebKit app does not meet, and versions that lag.
- **A Launchpad PPA**: Ubuntu only, and it builds from source on machines without network access,
  which a Node and Rust build with a bundled tool box cannot do.
- **An install script piped into the shell** (`curl … | sh`): the owner refused it, and it hides
  what runs as root.
- **npm**: the command is the whole app, about 270 MB, needing system libraries (WebKitGTK, GTK)
  that only the system package manager installs, and many servers have no Node.
- **A hosted service (packagecloud, Cloudsmith)**: another account and vendor for what four static
  folders on the existing bucket already do.

## Open

- The signing key is created once and its private half kept by the owner as well as in GitHub; if
  it is lost, every machine must add a new key.
- `wrangler r2 object put` uploads at most 300 MiB per file; the packages are about 270 MB. Past
  that, the publishing script must use R2's S3 API.
- The install guide gains the commands above only when the first archive is live.
