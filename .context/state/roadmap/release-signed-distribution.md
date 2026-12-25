# Release gate — signed public distribution

Status: **Open — 1.2.0 published for macOS/Linux on 2026-12-10, with its Linux package
archive. The Store refused its MSIX on 2026-12-21 over `unvirtualizedResources`; the manifest now
excludes only Liatir's two folders, and the tested, verified 1.2.1 MSIX was resubmitted the same
day and is in certification (see
[the refusal](#store-refusal-of-unvirtualizedresources-2026-12-21)). 1.1.0 is in the Microsoft Store.** The 0.3.0 MSIX must not be
submitted (its WSL2 consumer fails the status check of every installed Runtime Box, fixed in
`3eb5963c` — see [the OpenMM record](../../history/openmm-cuda-publication.md)). Store
submission/certification pending. The distribution channel is
decided ([decision](../../decisions/desktop-distribution-channel.md)) and the
build paths for all three platforms are implemented and have successful signed
macOS/Linux release evidence below.

This gate is deliberately unnumbered. The workbench plan numbers its gates 1 to
8, but "Gate 8" and "Gate 9" already name Runtime Box CI gates elsewhere in this
knowledge base, so a ninth workbench number would be ambiguous in exactly the
documents that reference both.

## Why this gate exists

Gate 7 originally carried both the local desktop matrix and the signed public
release. Those two halves have different blockers: the first is engineering, the
second is credentials, money and a distribution decision. Keeping them in one
gate meant a finished, fully executed body of work stayed open indefinitely
behind a purchase.

Gate 7 was therefore closed on 2026-08-20 at the local layer — implemented,
executed and cross-verified on macOS arm64, Windows x86_64 and Linux x86_64 —
and everything below moved here. See
[Gate 7 Beta 1 — macOS evidence](../../history/gate-7-beta1-macos.md) and
[Gate 7 Beta 1 — Windows and Linux evidence](../../history/gate-7-beta1-windows-linux.md)
for what is already proven.

Nothing here changes what "released" means. Local packaging is still not
evidence of a publishable release, and no signature requirement may be weakened
to make it look like one.

## What is already implemented

- `scripts/build-desktop-release.mjs` refuses to build without an exact semantic
  version and Git revision, an HTTPS updater endpoint, updater signing keys and
  platform signing inputs. It verifies artifacts but never publishes them.
- The macOS contract requires Developer ID inputs and Apple notarization
  credentials, and verifies signature and stapling.
- The Windows contract requires a 40-character certificate thumbprint or a PFX
  plus password, an HTTPS RFC 3161 timestamp URL, an NSIS installer and a
  `.nsis.zip` updater artifact, and runs `Get-AuthenticodeSignature` over both
  the installer and the executable it packages, demanding `Valid` plus a real
  countersignature.
- Both platforms have a local, unsigned package gate that is visibly separate
  from a release and produces no updater signature.
- Since 2026-09-28 the script also covers **Linux** (updater-signed AppImage plus
  `.deb` and `.rpm`, no code signature) and, with `--msix`, the **Microsoft
  Store package**: built without the updater crate and assembled by
  `scripts/desktop-msix.mjs`. `.github/workflows/desktop-release-build.yml`
  runs both on GitHub-hosted runners, dispatched by hand, and never publishes.
- Since 2026-10-01 the same workflow also builds **macOS** on an Apple-silicon runner
  (`macos-15`): the Developer ID certificate is imported into a keychain of that job only,
  the Native Tools box and the app are signed with it, and the app and the disk image are
  notarized. The credentials are repository secrets (`APPLE_CERTIFICATE`,
  `APPLE_CERTIFICATE_PASSWORD`, `APPLE_ID`, `APPLE_PASSWORD`) and variables
  (`APPLE_SIGNING_IDENTITY`, `APPLE_TEAM_ID`), set from the maintainer's signing folder.
  `targets: all` builds every platform from one revision.

## What is missing

| Item | Blocker |
| --- | --- |
| Apple notarization credentials | The Developer ID Application identity is in the maintainer's keychain; three copies are installed, all valid to 2031, so builds name the newest by its SHA-1, `CF1EC4A38CD20857E8C2A15DA87D06307EE4DCF2`, since the common name is ambiguous. Notarization is already configured through Apple ID credentials in GitHub; a separate App Store Connect API key is not required by the existing workflow. |
| Developer ID signatures inside the Native Tools box | **Resolved 2026-09-28:** Scrollcase 1.3.0 added `--codesign` and 1.4.0 `--codesign-entitlements`; the signed box (562 Mach-O files) passed its self-test and Apple accepted it on its own (submission `6123de1c-5b9d-484e-bdcd-1c34851fc502`, 0 issues). Original finding: the first notarization of `0.1.0` (submission `3779c3f5-7d35-40bd-b419-b6af768154db`, 2026-09-28, from `c60c7fd`) was rejected: the app itself passed, but Apple unpacks the embedded `native-tools-macos-aarch64-cpu.zip` and found 562 Mach-O files (`venv/lib`, `bin`, `libexec`, `sbin`) without a Developer ID signature, a secure timestamp or, for 104 executables, the hardened runtime. Scrollcase never runs `conda-unpack` and never rewrites a binary on extraction, so signatures applied before archiving stay valid; Scrollcase has no signing step yet. |
| Updater key pair | Generated 2026-09-28 on the maintainer's Mac: private key `~/.tauri/liatir-updater.key`, its password in the login Keychain item `liatir-updater-key`, public key in `~/.tauri/liatir-updater.key.pub`. In GitHub since 2026-09-28 (`TAURI_SIGNING_PRIVATE_KEY`, `TAURI_SIGNING_PRIVATE_KEY_PASSWORD`, variable `TAURI_SIGNING_PUBLIC_KEY`); backing it up outside that Mac is the maintainer's. Losing the private key means installed copies can never be updated again. |
| The `updates.liatir.com` feed | R2 bucket `liatir-updates` with custom domain `updates.liatir.com` created 2026-09-28; `scripts/desktop-update-manifest.mjs` writes `desktop/latest.json`. The live feed and public downloads serve 1.2.0 since 2026-12-10; public and R2 feed bytes were read back and matched. Each previous feed is kept before it is replaced. Downloads use the public `Liatir/liatir-releases` repository. |
| Linux package archive (`apt`/`dnf`/`zypper install liatir`) | Implemented 2026-12-05 ([decision](../../decisions/linux-package-archive.md)): the Linux release job builds it as `liatir-<version>-linux-archive`, and `scripts/publish-linux-package-archive.mjs --publish` uploads it to `liatir-updates` after the GitHub release is public. Its signing key is in GitHub as `LINUX_ARCHIVE_SIGNING_KEY` since 2026-12-05, its only copy by the owner's choice (fingerprint `494373C1…B5288A`). First published with 1.1.0 on 2026-12-05; the install guide carries its commands. |
| Microsoft Store identity in GitHub | Reserved 2026-09-28 (Store ID `9NDBJVZJVV1Z`, Package Family Name `Desktopr.Liatir_2a6896ac5t66t`): `MSIX_IDENTITY_NAME=Desktopr.Liatir`, `MSIX_IDENTITY_PUBLISHER=CN=B27DF8BD-5700-47C4-9719-CA85B3F0938A`, `MSIX_PUBLISHER_DISPLAY_NAME=Lorenzo Suffritti` (changed from `Desktopr` in Partner Center on 2026-09-29, before the first submission), shown to users as the publisher. Not secret; set as repository variables 2026-09-28. |
| A clean macOS arm64 machine or user for the install proof | Access, not code. |
| MSIX containment of Runtime Boxes, Python environments and WSL2 | Tested since 2026-12-09: both test workflows install the app from a signed test MSIX and run the UI suites and the server suite through it (see consequence 3 below). Open: the Store refused `unvirtualizedResources` for 1.2.0 on 2026-12-21; the narrowed manifest still has to pass those tests and be resubmitted ([the refusal](#store-refusal-of-unvirtualizedresources-2026-12-21)). |
| A real signed Beta A to Beta B update through the configured HTTPS feed, on macOS and Linux | Depends on all of the above. |

## 0.1.0 build evidence (2026-09-28, revision `4544e0e`)

- **macOS arm64**, built on the maintainer's Mac with `build-desktop-release.mjs`: Native Tools box
  code-signed by Scrollcase 1.4.0 (562 Mach-O files, self-test passed), app signed with
  `CF1EC4A38CD20857E8C2A15DA87D06307EE4DCF2` and notarized by Tauri (`spctl`: Notarized Developer ID).
  The disk image was not notarized by Tauri, so the script's DMG check failed; it was notarized
  (submission `d1ff99b3-c02d-4952-80e5-d1affe123af8`, Accepted), stapled, and passed the same
  `spctl`, `stapler validate` and `hdiutil verify` checks by hand. The script now does this itself.
  The updater archive holds the stapled app. Launched from it with an isolated `HOME`, the app stayed
  up, unpacked the box, and `samtools`, `bcftools`, `minimap2` and `h5repack` ran signed.
  SHA-256: DMG `febc3559…27626`, `Liatir_0.1.0_aarch64.app.tar.gz` `a10a97c5…9813b`.
- **Linux and the Store MSIX**, `desktop-release-build.yml` run 36449268531 at the same revision.
  Both updater signatures were verified against the public key before publishing.
- **Published 2026-09-29:** GitHub release `v0.1.0` in `Liatir/liatir-releases` (DMG, updater
  archive and signature, AppImage and signature, `.deb`, `.rpm`; GitHub's SHA-256 digests match the
  built files), and `https://updates.liatir.com/desktop/latest.json` (`Cache-Control: no-cache`)
  naming 0.1.0 for `darwin-aarch64` and `linux-x86_64`. Right after publishing, GitHub served a
  cached 500 for the DMG URL while the other assets downloaded; it cleared on its own.
- **Not done:** the Store submission (the maintainer uploads the MSIX in Partner Center), a
  clean-machine install, and a real A-to-B update, which needs 0.1.1.

## The version comes from package.json (2026-10-01)

0.1.1 was built with its version typed into the workflow while `package.json` still said 0.1.0,
so the site's homepage, which reads `package.json`, kept showing 0.1.0. The root `package.json` is
now the only source of the app version: `scripts/app-version.mjs` reads it for the conf scripts
and the local package gates, the release workflow takes it from the dispatched revision instead
of an input, and the release script refuses an `APP_VERSION` that differs. To release, bump
`package.json` (`npm version X.Y.Z --no-git-tag-version`), push, then dispatch the workflow.

The homepage of the public site (Cloudflare Pages project `liatir-docs`) reads the same
`package.json`, but the project rebuilds only for commits that change its build watch paths, which
covered `docs/` alone: the six commits from `9cb6a9d` to `1ad4fb0` were all skipped and the
homepage kept 0.1.0. `package.json` must be in the project's included build watch paths (a
dashboard setting the CLI cannot change; asked of the maintainer on 2026-10-01). The Download page
is unaffected: it reads the latest GitHub release at visit time.

## Every Runtime Box requires Liatir 0.2.1, so the app moved to 0.2.1 (2026-10-01)

Until `1ad4fb0`, dev builds called themselves 0.2.1 through a hand-written version in
`Cargo.toml`, and every published Runtime Box — AI Models and Tool Runtimes alike — was signed with
`minLiatirVersion` 0.2.1. The released 0.1.0 and 0.1.1 therefore refuse every box install ("This
Runtime Box requires Liatir 0.2.1 or newer"), and dev builds did too once `1ad4fb0` made them 0.1.1.
The 0.1.1 MSIX handed over for the Store has the same defect.

The app version moved to **0.2.1**, so the next release installs every published box. Lowering the
minimum instead was rejected: it is inside each signed release, so every box, GPU targets included,
would have to be rebuilt and republished. Two tests now keep this from recurring:
`tests/unit/runtime-box-ci-catalog.test.ts` fails when a published target requires a newer Liatir
than `package.json`, and `tests/unit/desktop-release-contract.test.ts` fails when a tracked copy of
the version (`Cargo.toml`, `tauri.conf.json`, the bridge constants, the `liatir` SDK, the browser
API bundle) differs from it. The SDK version script and the SDK type generator now read
`package.json` directly.

## 1.2.0 release checkpoint (2026-12-10)

1.2.0 ships [pipelines run on a server](../../decisions/remote-runs.md), several terminal commands
at once with `liatir status` and `--json`, AI Models one at a time, and the Store package fixed
(see consequence 3 below). The owner authorized on 2026-12-10 the release of 1.2.0 exactly as
1.1.0, **only once every test suite has run**: every suite of the `all` profile, on GitHub
(`ui.yml -f heavy=true`, `command-line.yml -f models=true`, CI), at the release revision. The
owner reported the same day that 1.1.0 is downloadable from the Microsoft Store; the owner uploads
the 1.2.0 MSIX to Partner Center personally, with the `unvirtualizedResources` justification
below. No Store action, Runtime Box or GPU workflow, or force-push is authorized. Work not yet committed
stays out of the release.

- [x] Version 1.2.0 in `package.json` and its tracked copies (`localdevconf`, `sdk:syncVersion`,
  `gen:sdk-types`); release notes in `docs/release-notes-v1.md`, and the six "Coming in the next
  version" notes removed from the guides. `gen:sdk-types` also rebuilt
  `packages/liatir-api/src/browser-api/index.js`, which had missed the frame fix of `72c22110`.
- [x] First full run at `c4cb12ae` (UI 48602578918, command line 48602586953, CI 48602594122):
  green on Linux, Windows and the Store package, real MHCflurry install included (on Windows
  through WSL2, also inside the MSIX package: the first Runtime Box installed there). It found
  two faults on the Mac. The heavy test had passed by mistake: GitHub's free Mac has 7 GB and
  every AI Model for a Mac asks for 8, so Install was disabled, and the test read "installed"
  in "not installed". The screens' pictures, taken on a larger screen, could not match its
  1024x768 one. Both fixed in `c9fee975`.
- [x] **Owner decision (2026-12-10): 1.2.0 ships without a real AI Model install on a Mac.**
  No free GitHub Mac can run one; a bigger Mac needs the paid Team plan. Since 1.1.0, only the
  shared install code changed (`frontend/src/lib/ai/`, AI Models one at a time), and that part
  is proven on Linux, Windows and the Store package; the Mac-specific path is unchanged.
- [x] The screens' pictures taken again on GitHub's Mac (`ui.yml -f suites=visual-e2e
  -f pictures=true`, run 48643446791), looked at one by one, and committed. The first take
  (run 48623304074) caught the sidebar halfway through fading its highlight from the last page,
  so the pictures now wait for every animation to end (`f26820c8`). GitHub's Mac capacity was
  short that day: three of the Mac jobs were cancelled before a machine took them, and re-run.
- [x] Every suite again at the release revision `b3efc521`, all green: UI
  [48647039487](https://github.com/Liatir/liatir-app/actions/runs/48647039487) (`heavy`: MHCflurry
  installed for real on Linux, Windows and the Store package; the screens compared on the Mac),
  command line [48647045952](https://github.com/Liatir/liatir-app/actions/runs/48647045952)
  (`models`), CI [48647051964](https://github.com/Liatir/liatir-app/actions/runs/48647051964).
- [x] `targets=all` at `b3efc521` as
  [run 48664773895](https://github.com/Liatir/liatir-app/actions/runs/48664773895): every job
  green; one Mac job got no machine and was re-queued. The macOS job's own checks: Apple accepted
  the app and the DMG, `stapler validate`, `codesign` valid, `spctl` Notarized Developer ID. The
  Linux job's archive script finished, which it does only after `gpgv` and `rpm --checksig` pass.
- [x] Artifacts downloaded by ID, each zip equal to GitHub's digest: macOS `16470070059`, Linux
  `16466637215`, archive `16464809973`, Store `16466171119`. Both updater signatures verified
  against `TAURI_SIGNING_PUBLIC_KEY` (key ID `d21d16a461aaa7d9`), one-byte corruption rejected. The
  macOS updater archive holds the stapled ticket and version 1.2.0. The archive, checked on Windows
  with Git's `gpgv` and `liatir.asc` alone (fingerprint `494373C1…B5288A`, identical to the live
  key): good signatures on `InRelease`, `Release.gpg` and `repomd.xml.asc`, a changed `repomd.xml`
  rejected; `Release` vouches for `Packages`, `Packages` for the `.deb`, `repomd.xml` for its
  index; its `.deb` and `.rpm` equal the downloads. No WSL2 needed this time.
- [x] Published [v1.2.0](https://github.com/Liatir/liatir-releases/releases/tag/v1.2.0), release ID
  `477476108`, `2026-12-10T23:52:40Z`, latest, target `4aa8693d` as before. All seven draft digests
  and the notes matched before publishing; all seven public URLs answer anonymously with the right
  length; the anonymous API names v1.2.0 latest.
- [x] Replaced `liatir-updates/desktop/latest.json` after those URLs answered: public response
  (`application/json`, `no-cache`) and R2 readback byte-identical to the generated file, SHA-256
  `61d7195aebddcc122e1279927dd5f981aa9249f749041d93dd017d2d2ea22b2d`. The 1.1.0 feed is kept in
  the ignored `tests/.artifacts/release-1.2.0/`.
- [x] The Linux package archive: `publish-linux-package-archive.mjs` without `--publish` listed
  the 18 files first, then uploaded them all and read every one back identical from
  `https://updates.liatir.com`.
- [x] An install from the live archive: `command-line.yml` dispatched with `published` as
  [run 48676767908](https://github.com/Liatir/liatir-app/actions/runs/48676767908). Clean Ubuntu
  24.04, Fedora and openSUSE Tumbleweed containers installed `liatir` 1.2.0 exactly as the guide
  says, then `liatir list --workspace Demo --install-xvfb` installed Xvfb and created the
  workspace.
- [x] The test tags `release-test-1.2.0` to `-4`, which pinned the test runs while `main` moved,
  deleted locally and on GitHub.
- **Store handoff:** artifact `liatir-1.2.0-microsoft-store` (ID `16466171119`) in run 48664773895,
  kept until 2026-12-24, and in the ignored `tests/.artifacts/release-1.2.0/microsoft-store/` on
  the maintainer's Windows machine. File `Liatir_1.2.0_x64.msix`, 273,133,190 bytes, SHA-256
  `b656b75b8036691b3a3d5f68284a5f6853f9ba19492da76eebbc54d91cebf3f7`, identity `Desktopr.Liatir`,
  publisher `CN=B27DF8BD-5700-47C4-9719-CA85B3F0938A`, version `1.2.0.0`, x64, unsigned; it
  declares `unvirtualizedResources`, so Partner Center asks for the justification below.

## Store refusal of `unvirtualizedResources` (2026-12-21)

The owner received Partner Center's report: policy **10.6.3 Capabilities**, "Your request to use
unvirtualizedResources has been reviewed and was denied based on the information provided." It
offers two ways on: remove the capability, or resubmit with new or expanded information on six
points — why the product needs it and what else was explored, the exact functionality, least
privilege, safeguards, a support contact, and an assurance that the app "will only write to the
specified paths". A resubmission without new information "will likely result in the same outcome".

The likely reason: 1.2.0 turned write virtualization off for all of AppData
(`desktop6:FileSystemWriteVirtualization` = `disabled`), which Microsoft's own
[flexible virtualization guide](https://learn.microsoft.com/en-us/windows/msix/desktop/flexible-virtualization)
calls "not a fine-grained tool".

- [x] **The manifest now excludes only Liatir's two folders**, `$(KnownFolder:RoamingAppData)\app.liatir.app`
  and `$(KnownFolder:LocalAppData)\app.liatir.app`, through `virtualization:ExcludedDirectories`
  (`scripts/desktop-msix.mjs`, folder name taken from the app identifier). Every other AppData
  location and every registry write stays virtualized. Liatir itself writes in AppData only there:
  its data (`app_data_dir`), its Python environments and the WebView (`app_local_data_dir`), its
  cache (`app_cache_dir`); its own SSH key is in `app_data_dir/ssh`, the person's `~/.ssh` is only
  read, and WSL2 uses the person's existing distribution. The capability itself stays: Microsoft
  requires it for flexible virtualization too.
- [x] **Windows 10 keeps working.** Microsoft's pages disagree on when Windows learned to exclude a
  single folder (the schema says build 20348, the guide says Windows 11); both say a Windows that
  cannot ignores the new element and honours the old one. So the old package-wide switch stays
  beside it, as the guide prescribes. Windows ships only through the Store, so dropping Windows 10
  would leave its users without Liatir.
- [x] Evidence: `tests/unit/desktop-release-contract.test.ts` checks the two folders and no third
  (16 of 16 pass). MakeAppx from Windows SDK 10.0.26100 packed a layout with the new manifest
  ("Package creation succeeded") and refused one with a misspelt element (C00CE014, "is unexpected
  according to content model"), so the schema check is real.
- **Owner authorization (2026-12-21):** commit and push the fix, run the Store tests on GitHub, and
  rebuild the Store package as **1.2.1**. Microsoft's pages do not say whether a refused version
  number can be uploaded again, hence the new number. 1.2.1 is for the Store only: macOS and Linux
  stay on 1.2.0, so the site's homepage, which reads `package.json`, shows v1.2.1 while its download
  buttons, which read the latest GitHub release, still give 1.2.0. The Store never published 1.2.0,
  so 1.2.1 also brings 1.2.0's changes and those on `main` since then to Windows; CellGemma among
  them stays hidden, as it is only a release candidate compiled into test binaries. The
  resubmission itself is not yet authorized: the owner offered to let Claude do it in Partner
  Center through Claude in Chrome, in the owner's own signed-in browser, stopping before the final
  submit for the owner's confirmation.
- [x] Version 1.2.1 in `package.json` and its tracked copies (`localdevconf`, `sdk:syncVersion`,
  `gen:sdk-types`), and a 1.2.1 entry in `docs/release-notes-v1.md`.
- [x] Pushed as `22155ca0` (fix and version) and `ee18ac6e` (the assistant's guide index, which the
  frontend build regenerates anyway, so both revisions build the same app). Every suite green:
  UI [50812364597](https://github.com/Liatir/liatir-app/actions/runs/50812364597) at `ee18ac6e`
  with `heavy` (Linux, Windows, macOS and the Store package; MHCflurry installed for real inside
  the Store package, 13:57 to 14:03 in its log), command line
  [50812241621](https://github.com/Liatir/liatir-app/actions/runs/50812241621) at `22155ca0`
  (the Store package and a server among its jobs), CI
  [50812299563](https://github.com/Liatir/liatir-app/actions/runs/50812299563) at `ee18ac6e`.
  GitHub's Windows runner is Windows Server 2025, so these exercise the per-folder exclusion, not
  the old switch: nothing Liatir needs lies outside the two folders.
- [x] The 1.2.1 MSIX: `desktop-release-build.yml` `targets=store`
  [run 50812370081](https://github.com/Liatir/liatir-app/actions/runs/50812370081) at `ee18ac6e`,
  artifact `liatir-1.2.1-microsoft-store` (ID `17443841104`, kept until 2027-01-04), its zip equal
  to GitHub's digest `3e526471…`. Kept in the ignored `tests/.artifacts/release-1.2.1/microsoft-store/`
  on the maintainer's Windows machine: `Liatir_1.2.1_x64.msix`, 273,135,080 bytes, SHA-256
  `e73414add61456cd1c92737c4d7be1639ba0c421504c2659dcac65249509bcc1`, identity `Desktopr.Liatir`,
  publisher `CN=B27DF8BD-5700-47C4-9719-CA85B3F0938A`, version `1.2.1.0`, x64, unsigned; its
  manifest read back with the two `ExcludedDirectory` entries and `unvirtualizedResources`.
- [x] **Resubmitted 2026-12-21** by Claude through Claude in Chrome in the owner's signed-in
  browser, at the owner's request and after the owner's explicit "send": Submission 9, the
  1.2.0 package replaced by `Liatir_1.2.1_x64.msix` (260.5 MB, v1.2.1.0, "Validated"), then
  **Resubmit for certification**; the overview then read "Update in certification". Settings
  carried over unchanged: publish as soon as it passes, and the update marked mandatory with a
  past date, so it is mandatory at once. **Partner Center limits the restricted-capability field
  to 500 characters**, so it holds a short version that points to the full justification below,
  saved in the product's Notes for Certification (Additional Testing Information, 6,000
  characters, numbered on the report's six points). Both read back intact after a reload. The
  short version:

  > Liatir runs Linux science tools through WSL2 and reaches servers with OpenSSH. Those programs
  > must read files Liatir writes in AppData; write virtualization hides them, so every tool fails
  > (verified on the installed Store package). The package now excludes only
  > %APPDATA%\app.liatir.app and %LOCALAPPDATA%\app.liatir.app via flexible virtualization; Liatir
  > writes only there. Full answers to all six points: Notes for Certification. Support:
  > contact@liatir.com
- [ ] Microsoft's decision (a few hours to 3 business days).
- **If it is refused again:** make the Store package Windows 11 only (`MinVersion` 10.0.22000.0,
  the old switch removed), so the capability covers the two folders on every machine. The last
  resort is the Store's own suggestion, removing the capability, which means moving Liatir's data
  out of AppData on Windows.

The justification for Partner Center (written for Microsoft's reviewers):

> Liatir (https://liatir.com) is a desktop app for bioinformatics. It runs scientific tools that
> exist only as Linux programs through WSL2, runs the user's Python, R and Node.js plugins, and
> connects to the user's own servers with the Windows OpenSSH client (ssh, ssh-keygen).
>
> Why Liatir needs this capability: these separate programs must read files Liatir writes for
> them: tool files copied out of the install folder (WSL2 cannot read C:\Program
> Files\WindowsApps), the key Liatir uses to sign in to a server, plugin environments, and the
> user's data. With file system write virtualization, Windows keeps these writes in a private
> per-package copy that WSL2 and ssh never see, so no tool runs and no server can be added. We
> confirmed this by installing the Store package in our automated Windows tests. Our earlier
> package kept virtualization on and ran tools from the install folder; both failed for these
> reasons. Our previous submission turned virtualization off for the whole package; this one
> narrows it to two folders.
>
> Least privilege: the package uses flexible virtualization (virtualization:ExcludedDirectories)
> to exclude exactly two folders, both named after the app's identifier:
> %APPDATA%\app.liatir.app and %LOCALAPPDATA%\app.liatir.app. Every other AppData location and
> every registry write stays virtualized and is removed on uninstall. Windows versions that cannot
> exclude single folders honour only the older package-wide setting, as Microsoft's flexible
> virtualization documentation describes; Liatir itself writes to the same two folders there.
> Liatir runs as the signed-in user at medium integrity and never asks for administrator rights.
>
> Safeguards: Liatir never writes into another app's folders through this capability. Tool files
> copied for WSL2 are checked against their SHA-256 digest before every use, and a copy that does
> not match is deleted.
>
> Support: contact@liatir.com, https://liatir.com
>
> Assurance: we confirm that Liatir uses unvirtualizedResources only for the purposes described
> above, and writes only to %APPDATA%\app.liatir.app and %LOCALAPPDATA%\app.liatir.app.

## 1.1.0 release checkpoint (2026-12-05)

1.1.0 ships the Linux [command line](../../decisions/headless-cli-linux-only.md), `.lia` files
opened from the operating system, and the first [package archive](../../decisions/linux-package-archive.md).
The owner authorized on 2026-12-05 the release of 1.1.0 for macOS and Linux exactly as 1.0.0, the
update feed, and the archive's first publication; the owner uploads the MSIX to Partner Center
personally. No Store action, Runtime Box or GPU workflow, or force-push is authorized. Work not
yet committed stays out of the release.

- [x] Signing, updater, archive and Store configuration names exist; no v1.1.0 exists; wrangler is
  logged in; the live 1.0.0 feed (`da1afbc7…`) was saved to the ignored
  `tests/.artifacts/release-1.1.0/` first.
- [x] Version 1.1.0 in `package.json` and its tracked copies (`localdevconf`, `sdk:syncVersion`,
  `gen:sdk-types`); release notes and install commands in `docs/`. The version, conf-drift, archive
  and catalog contract tests pass (53 of 53).
- [x] `test:verify` at the release revision: every job of the release build runs it first, on
  macOS, Linux and Windows, from a clean checkout; it passed in all three jobs of the build below.
- [x] `desktop-release-build.yml`, `targets=all`, at `9316c1d6` as
  [run 47529191608](https://github.com/Liatir/liatir-app/actions/runs/47529191608): macOS, Store
  and Native Tools succeeded (`test:verify` passed in each job); Linux failed. Nothing from it is
  used.
- **Defect: the archive step could not sign the `.rpm`** (`gpg: signing failed: File exists`). gpg
  writes the package's signature to `<package>.sig`, and a release build already holds Tauri's
  updater signature under that name; the test workflow builds without the updater key, so it had
  none. The script now signs a copy in the archive folder and copies it back. Regression coverage:
  `command-line.yml` puts a stand-in `.sig` beside each package first; in WSL, dummy `liatir`
  packages with a `.sig` beside them failed the old script with the same error and passed the new
  one, the download and archive `.rpm` identical. Retry limit: one `targets=all` build at the fixed
  revision, so all three platforms come from one revision.
- [x] `targets=all` at `a39311a8` as
  [run 47532171256](https://github.com/Liatir/liatir-app/actions/runs/47532171256): every job green
  on the first attempt. All three platforms come from `a39311a8`. The macOS job's own checks:
  `codesign` valid, `spctl` Notarized Developer ID for the app and the DMG, `stapler validate` for
  both.
- [x] Artifacts downloaded by ID, each zip equal to GitHub's digest: Linux `15938835445`, macOS
  `15938346448`, archive `15938327382`, Store `15937413899`. Both updater signatures verified
  against `TAURI_SIGNING_PUBLIC_KEY` with Node's crypto (file and trusted comment, key ID
  `d21d16a461aaa7d9`), one-byte corruption rejected. The macOS updater archive holds the stapled
  ticket (`Contents/CodeResources`) and version 1.1.0; the session ran on Windows, so `spctl` was
  not repeated outside the job. The archive, checked in WSL with `liatir.asc` alone: `gpgv` good
  for `InRelease`, `Release.gpg` and `repomd.xml.asc`, `Release` vouches for `Packages`, `rpm
  --checksig` signatures OK (key `F623466111B5288A`); its `.deb` and `.rpm` equal the downloads.
- [x] Published [v1.1.0](https://github.com/Liatir/liatir-releases/releases/tag/v1.1.0), release ID
  `470415723`, `2026-12-05T15:10:01Z`, latest, target `4aa8693d` as before. All seven draft digests
  matched the verified files before publishing; all seven public URLs answer anonymously with the
  right length; the anonymous API names v1.1.0 latest.
- [x] Replaced `liatir-updates/desktop/latest.json` after those URLs answered: public response
  (`application/json`, `no-cache`) and R2 readback byte-identical to the generated file, SHA-256
  `8009aa97dd8f5e10b27305332b4319db24961a528bdb5c34315faa64063da541`. The 1.0.0 feed is kept in
  the ignored `tests/.artifacts/release-1.1.0/`.
- **Defect: the first archive upload stopped at the `.deb`.** On Windows the publishing script ran
  `npx` through cmd.exe, which split `public, max-age=…` into separate words, so wrangler refused
  them; only `liatir.asc` had been uploaded and no index named anything new. The script now starts
  wrangler's own script under Node with no shell. The rerun uploaded all 18 files and read every
  one back identical from `https://updates.liatir.com`.
- [x] An install from the live archive: `command-line.yml` dispatched with `published` as
  [run 47534894136](https://github.com/Liatir/liatir-app/actions/runs/47534894136). Clean Ubuntu
  24.04, Fedora and openSUSE Tumbleweed containers installed `liatir` 1.1.0 exactly as the guide
  says, then `liatir list --workspace Demo --install-xvfb` installed Xvfb with each package manager
  and created the workspace.
- **Store handoff:** artifact `liatir-1.1.0-microsoft-store` (ID `15937413899`) in run 47532171256,
  kept until 2026-12-19, and in the ignored `tests/.artifacts/release-1.1.0/store/` on the
  maintainer's Windows machine. File `Liatir_1.1.0_x64.msix`, 273,073,690 bytes, SHA-256
  `438c6d7d91de692e2670e86ff9909fa93e5d32d6307027e16df5700bf92012af`, identity `Desktopr.Liatir`,
  publisher `CN=B27DF8BD-5700-47C4-9719-CA85B3F0938A`, version `1.1.0.0`, x64, unsigned.

## 1.0.0 release checkpoint (2026-11-13)

1.0.0 ships the [Liatir 1.0 workbench](./liatir-1.0.md) and Quenta's Stage. The owner authorized
on 2026-11-13 the fast-forward of `main` to the reviewed `liatir-1.0` branch (which runs the public
SDK mirror), `desktop-release-build.yml` with `targets=all`, and publication for macOS and Linux
exactly as 0.4.0; the owner uploads the MSIX to Partner Center personally. No Store action,
Runtime Box or GPU workflow, or force-push is authorized.

- [x] Version 1.0.0 already in the root `package.json` and its tracked copies (the release
  contract test passes). Review fixes committed as `97007d59`; `test:verify` 7/7 suites (833 unit
  tests, report `2026-11-13T16-10-03-098Z`), real-app workbench and Quenta specs 10 passed, 0
  failed, 5 skipped; Syngraphe clean.
- [x] Signing, updater and Store configuration names exist; the configured updater key equals
  `~/.tauri/liatir-updater.key.pub`; no v1.0.0 exists; the live 0.4.0 feed (`c3540347…`) was saved
  to the ignored `tests/.artifacts/release-1.0.0/` first. `origin/main` (`cd914e6e`) is an ancestor
  of the branch, so `main` moves by fast-forward.
- [x] `main` fast-forwarded to `a7296d61` (equal to `liatir-1.0`); Sync public SDK run 43464598165
  succeeded. `targets=all` dispatched as
  [run 43464607934](https://github.com/Liatir/liatir-app/actions/runs/43464607934) at that SHA:
  Native Tools and Linux succeeded; macOS and Store failed. Nothing from it is used.
- **Defect: macOS notarization refused.** Apple answered `403 A required agreement is missing or
  has expired` after signing. Not a code problem: the owner must accept the current agreement in
  the Apple Developer account, then the macOS job is run again. No retry before that.
- **Defect: the Store job failed `test:verify` on Windows.** `presentation-document.test.ts`
  hashes the sandbox page's inline script and finds it in the CSP; the Windows checkout turned the
  file's line breaks into CRLF, so the hash differed. (The app itself would still match: the HTML
  parser normalizes line breaks before CSP hashing.) `.gitattributes` now keeps that file LF on
  every checkout, so the shipped file is byte-identical across platforms. Coverage is the same test,
  which the Store job runs on Windows. Retry limit: one Store build at the fixed revision.
- [x] Fix committed as `a6841c29`; `main` fast-forwarded to it. `linux-and-store` dispatched as
  [run 43468699625](https://github.com/Liatir/liatir-app/actions/runs/43468699625): Native Tools,
  Linux and Store succeeded (the Store job's `test:verify` passed on Windows). After the owner
  accepted Apple's agreement on 2026-11-14, `macos` dispatched at the same SHA as
  [run 43547313611](https://github.com/Liatir/liatir-app/actions/runs/43547313611), first attempt
  green. All three platforms come from `a6841c29`.
- [x] Artifacts downloaded by ID and their GitHub digests checked: Linux `14060893385`, Store
  `14061751370`, macOS `14095850196`. Both updater signatures verified against
  `TAURI_SIGNING_PUBLIC_KEY` with Node's crypto (file and trusted comment, key ID `d21d16a461aaa7d9`
  — printed in the reverse byte order by the scratch verifier), one-byte corruption rejected. App in
  the updater archive and in the DMG: `codesign --verify --deep --strict`, `stapler validate`,
  `spctl` Notarized Developer ID, team `UC22LVU6ZY`, version 1.0.0. DMG: `spctl`, `stapler
  validate`, `hdiutil verify`.
- [x] Published [v1.0.0](https://github.com/Liatir/liatir-releases/releases/tag/v1.0.0), release ID
  `444975982`, `2026-11-14T03:08:59Z`, latest, target `4aa8693d` as before. All seven GitHub digests
  matched the verified files in the draft before publishing; all seven public URLs answer
  anonymously with the right length; the anonymous API names v1.0.0 latest; the homepage shows
  1.0.0.
- [x] Replaced `liatir-updates/desktop/latest.json` after those URLs answered. Public response
  (`application/json`, `no-cache`) and R2 readback are byte-identical to the generated file, SHA-256
  `da1afbc75f4cd1365ba52aee152085b67df71a76f3bffe7cc7f51c5314e2d80c`. The previous 0.4.0 feed is
  kept in the ignored `tests/.artifacts/release-1.0.0/`.
- **Store handoff:** artifact `liatir-1.0.0-microsoft-store` (ID `14061751370`) in run 43468699625,
  kept until 2026-11-27, and in the ignored `tests/.artifacts/release-1.0.0/store/` on the
  maintainer's Mac. File `Liatir_1.0.0_x64.msix`, 273,001,847 bytes, SHA-256
  `2f879330826b5f3046dbd6b6e3c3003a7bac3a8a405808a0733523b7b053feae`, identity `Desktopr.Liatir`,
  publisher `CN=B27DF8BD-5700-47C4-9719-CA85B3F0938A`, version `1.0.0.0`, x64, unsigned, no updater.
- **Not done:** the MSIX was not sideloaded on Windows (the session ran on the Mac).

## 0.4.0 release checkpoint (2026-11-06)

0.4.0 ships the Scientific Simulation Suite: six Tool Runtimes, nine tools. The owner authorized on
2026-11-06 every step below and uploads the MSIX to Partner Center personally. No Store action,
Runtime Box or GPU workflow, or force-push was performed.

- [x] Clean `main` at `22e8f06b`, equal to remote; signing, updater and Store configuration names
  exist, the configured updater key equals `~/.tauri/liatir-updater.key.pub`, no v0.4.0 existed, and
  the live 0.3.1 feed (`ed56b381…`) was saved first.
- [x] Set 0.4.0 in the root `package.json`, propagated as for 0.3.1: the same ten files, version
  strings only. All seven `test:verify` suites passed on macOS arm64 (104 files / 798 tests, 7
  skipped, report `2026-11-06T00-39-18-559Z`), and Syngraphe.
- [x] Commit/push `e7b089f86f73d090c535030ef8842127ce82072d` (read back through git and the API);
  `targets=all` dispatched as [run 42138532598](https://github.com/Liatir/liatir-app/actions/runs/42138532598),
  identity verified. The first macOS build with Scrollcase 1.5.0 built, signed and self-tested the
  Native Tools box without error.
- **Defect: the macOS job took three attempts, and the second was green but unpublishable.** Both
  failures happened while stapling, the step that fetches Apple's ticket after an accepted
  notarization.
  - Attempt 1 failed visibly: the DMG was accepted, then `stapler staple` exited 68 when the
    connection to `api.apple-cloudkit.com` dropped (`NSURLErrorDomain -1005`).
  - Attempt 2 passed every job, but the app in both the DMG and the updater archive had **no ticket**
    (`stapler validate` refused it, while the published 0.3.1 app passes). Tauri's `staple_app`
    (`tauri-macos-sign`, CLI 2.11.4) runs `stapler` with `.output()` and never reads its status or
    prints its output, so the failure was silent and its reason is inferred: the same dropped
    connection, on a newer runner image (`20261021.618`, 0.3.1 used `20260828.587`). `spctl` still
    said Notarized Developer ID because it could ask Apple online, and the release script only
    checked the DMG's ticket. Stapling a local copy worked, so Apple held the ticket. Without it, the
    first launch depends on reaching Apple, which an offline app must not. Stapling and re-signing
    by hand was rejected: it would mean a DMG that CI never built and using the signing keys off the
    release path.
  - Attempt 3 (macOS job only, same revision, Linux and Store kept) carried the ticket in both.
  - `requireArtifacts` now runs `stapler validate` on the app (it was observed refusing attempt 2's
    app). This only makes the failure visible: Tauri packages right after its own staple, so a
    retry in the script cannot reach the archive and the DMG. Until that changes, a build that fails
    here is simply re-run with `gh run rerun <run> --job <macOS job>`.
  - **A re-run leaves two artifacts with one name in the run.** `liatir-0.4.0-macos` exists twice:
    `13493368898` is attempt 3, `13467948919` is attempt 2 and must never be used. Download by ID
    and check the digest, not with `gh run download -n`.
- [x] Native Tools job ran "Test the WSL2 Scrollcase consumer" at that SHA: 3 passed, 0 failed. Store
  job `127633745559` (attempt 1, kept by the re-runs) downloaded that run's artifact
  `native-tools-linux-x86_64-cpu` (ID `13466614523`, digest `fe1fad55…` checked by the action). In the
  downloaded MSIX all four `native-tools/` files are byte-identical to that artifact; the consumer
  is 1,135,312 bytes, SHA-256 `f7d8f23293ab6948ee59143a9492dfdf957e1030cc4b341bebe3b5c1bbcefa75`,
  contains the on-demand asset code GNINA's install needs (`a606094f` is an ancestor of the release
  SHA) and no `pythonEntryPoint`.
- [x] Both updater signatures verified against `TAURI_SIGNING_PUBLIC_KEY` (file and trusted comment,
  key ID `d21d16a461aaa7d9`, with Node's crypto), one-byte corruption rejected. App in the updater
  archive and in the DMG: `stapler validate`, `codesign --verify --deep --strict`; `spctl` Notarized
  Developer ID, team `UC22LVU6ZY`, version 0.4.0. DMG: `spctl`, `stapler validate`, `hdiutil verify`.
- [x] Published [v0.4.0](https://github.com/Liatir/liatir-releases/releases/tag/v0.4.0), release ID
  `436345854`, `2026-11-06T10:15:25Z`, latest, target `4aa8693d` as before. All seven GitHub digests
  match the verified files (draft compared before publishing); all seven public URLs answer
  anonymously with the right length; the anonymous API names v0.4.0 latest; the homepage shows
  0.4.0.
- [x] Replaced `liatir-updates/desktop/latest.json` after those URLs answered. Public response
  (`application/json`, `no-cache`) and R2 readback are byte-identical to the generated file, SHA-256
  `c3540347e0913448423cbe87c0ff8740351b41c50e94fa0ed03a28e808f9b78c`. The previous 0.3.1 feed is
  kept in the ignored `tests/.artifacts/release-0.4.0/`.
- **Store handoff:** artifact `liatir-0.4.0-microsoft-store` (ID `13468136210`) in run 42138532598,
  kept until 2026-11-20, and in the ignored `tests/.artifacts/release-0.4.0/` on the maintainer's
  Mac. File `Liatir_0.4.0_x64.msix`, 272,592,718 bytes, SHA-256
  `c6a990dad2a2e80fad80be4371fb23ab704b58f746ccf0e47feb60c6dc2710a9`, identity `Desktopr.Liatir`,
  publisher `CN=B27DF8BD-5700-47C4-9719-CA85B3F0938A`, version `0.4.0.0`, x64, unsigned, no updater.
- **Not done:** the session ran on the Mac, so the MSIX was not sideloaded on Windows, and no suite
  box was installed from the released app (next action in the
  [suite plan](./scientific-simulation-suite.md)).

## 0.3.1 release checkpoint (2026-10-28)

0.3.1 exists so the Store MSIX carries the corrected WSL2 consumer (`3eb5963c`); the 0.3.0 MSIX
must not be submitted. It also ships the published OpenMM Tool Runtime. The owner authorized on
2026-10-28 the version commit/push, `desktop-release-build.yml` with `targets=all`, and publication
for macOS and Linux exactly as 0.3.0; the owner uploads the MSIX to Partner Center personally. No
Store action, Runtime Box or GPU workflow, or force-push is authorized.

- [x] Verify clean `main` at `e194f615`, equal to remote `main`; all signing, updater and Store
  configuration names exist, the configured updater public key equals the one 0.3.0 was verified
  against, no v0.3.1 release exists, and the live 0.3.0 feed (`24b4726f…`) was saved before changes.
- [x] Set 0.3.1 in the root `package.json`, propagated with `localdevconf`, `sdk:syncVersion` and
  `gen:sdk-types`: the same ten files as 0.3.0, version strings only. `src-tauri/Cargo.lock` still
  names the app 0.2.1, as it did through 0.3.0; lockfiles are left alone.
- [x] Pass all seven `test:verify` suites (92 files / 718 tests, 7 skipped, report
  `2026-10-28T11-54-18-961Z`) and Syngraphe, on macOS arm64.
- [x] Commit/push `11215878a412da8bd18b1bfcf8c8d8bc0f923241` (read back through git and the API);
  dispatch `targets=all` as [run 40683744337](https://github.com/Liatir/liatir-app/actions/runs/40683744337),
  identity verified (workflow path, `workflow_dispatch`, `main`, full SHA; macOS and Native Tools
  jobs both started, which only `all` does). All five jobs passed, 11:55–12:20Z.
- [x] Native Tools job `122800734669` ran "Test the WSL2 Scrollcase consumer" at that SHA: 3 passed,
  0 failed, step `success`. Store job `122802180772` downloaded that run's artifact
  `native-tools-linux-x86_64-cpu` (ID `12814237323`, digest `112adf2f…` checked by the action) and
  packed `native-tools\native-tools-box-consumer`. In the downloaded MSIX all four `native-tools/`
  files are byte-identical to that artifact; the consumer is 1,131,216 bytes, SHA-256
  `6fac3d0207054b693f93f17f357ae916cad48979685d9112e222bf99ccdf4f1c`, and contains no
  `pythonEntryPoint` (the 0.3.0 MSIX's consumer, `70c98c5c…`, contains `/release/pythonEntryPoint`).
  `3eb5963c` is an ancestor of the release SHA, where the field appears only in the crate's tests.
- [x] Both updater signatures verified with `minisign-verify` against `TAURI_SIGNING_PUBLIC_KEY`,
  one-byte corruption rejected. App: `codesign --verify --deep --strict`, `spctl` Notarized
  Developer ID, stapled, team `UC22LVU6ZY`, version 0.3.1. DMG: `spctl`, `stapler validate`,
  `hdiutil verify` all passed.
- [x] Published [v0.3.1](https://github.com/Liatir/liatir-releases/releases/tag/v0.3.1), release ID
  `426640039`, `2026-10-28T12:28:36Z`, latest, target `4aa8693d` as 0.3.0. All seven GitHub
  sizes and digests match the verified files; all seven public URLs answer anonymously with the
  right length; the anonymous API names v0.3.1 latest.
- [x] Replaced `liatir-updates/desktop/latest.json` after both updater URLs answered 200. Public
  response (`application/json`, `no-cache`) and R2 readback are byte-identical to the generated
  file, SHA-256 `ed56b3811f18fb005a904d9bf593485b1dd6632afaa9ec3497adb6258c05e27f`. The previous
  0.3.0 feed (`24b4726f…`) is kept in the ignored `tests/.artifacts/release-0.3.1/`.
- **Store handoff:** artifact `liatir-0.3.1-microsoft-store` in run 40683744337 (kept until
  2026-11-11), file `Liatir_0.3.1_x64.msix`, 272,440,388 bytes, SHA-256
  `109951e58ac648db3252b48a04a46e0f8a326be9867b55097e1d2a092fa9aba2`, identity `Desktopr.Liatir`,
  publisher `CN=B27DF8BD-5700-47C4-9719-CA85B3F0938A`, version `0.3.1.0`, x64, unsigned, no
  updater. The owner uploads it to Partner Center; this replaces the 0.3.0 MSIX.
- **Not done:** the session ran on the Mac, so the MSIX was not sideloaded on Windows; Runtime Box
  installation inside the MSIX container remains unproven. The consumer it carries is the one
  proven through WSL2 in the Windows test app (see the OpenMM record).

## 0.3.0 release checkpoint (2026-10-27)

The owner explicitly requested publication of desktop version 0.3.0 after checking
the existing three-platform workflow. This authorizes the version commit/push,
`desktop-release-build.yml` with `targets=all`, verified public downloads in
`Liatir/liatir-releases`, and the existing R2 updater feed. It does not include npm
publication, GPU workflows or AI Model downloads/tests.

- [x] Verify clean `main` at `aaa63be9`, equal to remote `main` before version changes.
- [x] Inspect workflow definition and all signing/Store configuration names; all required
  names exist. Verify public `Liatir/liatir-releases` write access and no existing v0.3.0.
- [x] Synchronize root version and generated copies to 0.3.0; dependency resolutions are unchanged
  (npm lock changes are package-identity version metadata only).
- [x] Pass all seven `test:verify` suites (92 files / 718 tests, report
  `2026-10-27T00-11-17-423Z`) and Syngraphe. Optional local R/C++/WASI toolchains were enabled;
  no heavy model tests ran. Preserve the existing runtime desktop validation recorded in the
  [runtime plan](../r-and-native-plugin-runtime-support.md).
- [x] Commit/push version revision `84e714ac38781a53a15dee1d3f3f6d6d32c3567d` to `main`.
  Dispatch `targets=all` in [run 40424923018](https://github.com/Liatir/liatir-app/actions/runs/40424923018)
  and verify its repository, `workflow_dispatch` event, branch and full head SHA immediately.
- [x] Build macOS arm64, Linux x86_64 and Store x86_64 from the corrected revision below.
- [x] Download and verify artifact identity, updater signatures, macOS notarization and MSIX metadata.
- [x] Publish verified downloads and check all seven GitHub asset hashes and public availability.
- [x] Publish and read back the two-platform updater feed only after downloads are available.
- [x] Record the verified Store handoff; submission and certification remain pending.

### Clean-checkout prerequisite defect

Run 40424923018 exposed a missing prerequisite before packaging: the unit suite's
plain-Node e2e-spec loading check imports `liatir-core/dist/single-cell-showcase.js`,
but the unit command did not build core first. A developer checkout's existing
`dist/` masked it. All three package jobs failed on the same missing import before
compilation; no package was published.
The correction belongs in the common `test:unit` entry point, preserving all tests
and avoiding release-only workarounds. The existing build-order guard was expanded
and observed failing before changing the command. The exact Node import failure
was reproduced locally with compiled core absent, then the corrected common
entry point regenerated it and passed all seven verify suites (92 files / 718 tests).
Proceed with one corrected all-target dispatch; inspect any new failure before
another retry.

Corrected verify report: `2026-10-27T00-20-01-927Z` (all seven suites, 718 tests).
The correction is committed and pushed as `622647f806a52bb71de88dafff94d0212ceb4600`.
The corrected all-target [run 40425839349](https://github.com/Liatir/liatir-app/actions/runs/40425839349)
was immediately verified against that full SHA, `main`, `workflow_dispatch`, and
the unchanged 0.3.0 version/workflow definition. This is the candidate release run.

Linux package job `121932114820` and Store job `121932114829` completed successfully.
The downloaded MSIX declares `Desktopr.Liatir`, the reserved publisher, x64 and
version `0.3.0.0`, and its executable contains no in-app updater. At this intermediate
checkpoint macOS was still in progress and no public release/feed change had been made.

The Linux AppImage's file and trusted-comment signatures were verified with
`minisign-verify` 0.2.5 against the configured updater public key; a one-byte
corruption was rejected. The four verified Linux artifacts were uploaded to the
private v0.3.0 release draft in `Liatir/liatir-releases`, targeting that binary
host repository's `4aa8693d` commit (the application source revision remains
`622647f8`, recorded in the notes). All four GitHub asset digests and sizes match
the local verified files. The draft was kept private until macOS passed verification.

### Published 0.3.0 evidence

- All five jobs in run 40425839349 passed at source revision
  `622647f806a52bb71de88dafff94d0212ceb4600`. Linux and Windows package verification
  and macOS signing/notarization gates passed. This proves builds, not clean-machine
  runtime execution or an installed A-to-B update.
- Both updater files and trusted comments verified against `TAURI_SIGNING_PUBLIC_KEY`
  with the existing `minisign-verify` 0.2.5 crate; one-byte corruption of each was
  rejected. The macOS app and DMG passed `spctl` (Notarized Developer ID) and
  `stapler validate`; the app passed `codesign --verify --deep --strict`, its version
  is 0.3.0 and its signing team is `UC22LVU6ZY`; the DMG passed `hdiutil verify`.
- [Public release v0.3.0](https://github.com/Liatir/liatir-releases/releases/tag/v0.3.0),
  release ID `424921156`, published `2026-10-27T00:52:32Z`, marked latest. All seven
  asset sizes and SHA-256 digests match the verified files. The anonymous GitHub
  API returns v0.3.0 as latest, and all seven downloads answered 200 with the right
  sizes. The homepage also shows 0.3.0.
- The existing R2 object `liatir-updates/desktop/latest.json` was replaced only
  after both updater downloads were publicly available. Its public response and
  remote R2 readback match the generated two-platform 0.3.0 file byte-for-byte,
  with `application/json`, `Cache-Control: no-cache`, SHA-256
  `24b4726f9c8ce20027dd83612b905d315a12f1adf9bbd77e6866171cd2a932fb`.
- Store handoff: artifact `liatir-0.3.0-microsoft-store` in the same successful run,
  file `Liatir_0.3.0_x64.msix`, SHA-256
  `1b07a2717033524d4f4a15f98efabda2af4bdaac8f0220ea4b1d28635ed8a16d`.
  It declares `Desktopr.Liatir`, the reserved publisher and version `0.3.0.0`, x64,
  and no in-app updater. It is unsigned for Microsoft to sign during certification.
  The local verified copy is retained in ignored release artifacts. The repository
  has no Partner Center submission integration/credentials, so Store upload and
  certification remain pending; this is not a claimed Store publication.
- No npm package publication, GPU workflow, heavy-model test, trust-root change,
  dependency resolution update or signature relaxation was performed. The existing
  clean-machine install/update and cross-platform runtime signoff boundaries remain open.

## 0.2.1 build evidence (2026-10-01, revision `7cfc948`)

0.2.1 makes Runtime Boxes installable (above) and lets Windows install Linux CUDA boxes through
WSL2 from the AI Models page.

- **Build:** `desktop-release-build.yml` run 36879407525, `targets=all`, head `7cfc948`, all five
  jobs successful. Artifacts `liatir-0.2.1-macos`, `liatir-0.2.1-linux` and
  `liatir-0.2.1-microsoft-store`, kept until 2026-10-15.
- **Verified on the maintainer's Mac before publishing:** both updater signatures against
  `TAURI_SIGNING_PUBLIC_KEY` (file and trusted comment, prehashed Ed25519, checked with Node's
  crypto because `minisign` is not installed there; a copy with one byte flipped was rejected).
  The DMG passed `spctl` (Notarized Developer ID), `stapler validate` and `hdiutil verify`; the app
  in the updater archive passed `codesign --verify --deep --strict`, `spctl` and `stapler
  validate`, version 0.2.1, team `UC22LVU6ZY`. The MSIX declares `Desktopr.Liatir`, the reserved
  publisher and version `0.2.1.0`, and contains no updater (SHA-256 `f5ad7d1b…2663`).
- **Published 2026-10-01:** GitHub release `v0.2.1` in `Liatir/liatir-releases`, marked latest,
  same seven files and naming as 0.1.1; GitHub's SHA-256 digests match all seven verified files.
  Then `desktop/latest.json` in `liatir-updates`, naming 0.2.1 for `darwin-aarch64` and
  `linux-x86_64`, uploaded with `wrangler r2 object put` (`application/json`, `no-cache`) only
  after both updater URLs answered with the right size; the file served at `updates.liatir.com`
  is byte-identical to the generated one. The public homepage shows 0.2.1.
- **Store:** the 0.2.1 MSIX from run 36879407525 was handed to the maintainer for Partner Center,
  in place of the 0.1.1 one, which cannot install any Runtime Box.

## 0.1.1 build evidence (2026-09-30, revision `9cb6a9d`)

0.1.1 carries the viewer fixes found in 0.1.0: the 3D viewers were blank under the production
policy, and JBrowse never started ([decision](../../decisions/viewers-run-in-a-static-sandbox-host-page.md)).

- **Linux and the Store MSIX**, `desktop-release-build.yml` run 36747975085, `app_version=0.1.1`,
  `targets=linux-and-store`, all three jobs successful. Artifacts `liatir-0.1.1-linux` and
  `liatir-0.1.1-microsoft-store`, kept until 2026-10-14.
- **macOS arm64**: not built in that run, which had no macOS job yet. The job was added on
  2026-10-01, and 0.1.1 was rebuilt for every platform from one revision so the release is
  consistent.
- **The published build is run 36856377156** at revision `270f1d3` (`targets=all`): the macOS job
  signed the Native Tools box and the app with the Developer ID certificate and notarized the app
  and the disk image on GitHub, on its first run. Before publishing, on the maintainer's Mac: both
  updater signatures verified against `TAURI_SIGNING_PUBLIC_KEY` (minisign, file and trusted
  comment; a one-byte change to a copy was rejected); the DMG passed `spctl` (Notarized Developer
  ID), `stapler validate` and `hdiutil verify`; the app in the updater archive passed `codesign
  --verify --deep --strict`, `spctl` and `stapler validate`, version 0.1.1, team `UC22LVU6ZY`.
- **Published 2026-10-01:** GitHub release `v0.1.1` in `Liatir/liatir-releases`, marked latest,
  with the DMG, updater archive and signature, AppImage and signature, `.deb` and `.rpm`; GitHub's
  SHA-256 digests match all seven verified files. Then `desktop/latest.json` in R2 bucket
  `liatir-updates`, naming 0.1.1 for `darwin-aarch64` and `linux-x86_64`, uploaded with
  `wrangler r2 object put` (`application/json`, `no-cache`) only after both updater URLs answered
  200 with the right size; the file served at `updates.liatir.com` is byte-identical to the
  generated one. This is the first update a 0.1.0 installation is offered.
- **Store:** the 0.1.1 MSIX from the same run was handed to the maintainer for Partner Center.

## The Windows decision: Microsoft Store (2026-08-20)

The maintainer decided that Windows will be distributed through the Microsoft
Store rather than by buying a code-signing certificate. That is a reasonable
call on cost, but it is a change of distribution model, not the same work minus
the certificate, and it invalidates part of what Gate 7 proved on Windows.

Three consequences have to be settled before this route is committed to:

1. **The NSIS installer is not what a Store submission takes.** Settled
   2026-09-28: an MSIX, assembled by `scripts/desktop-msix.mjs` and left
   unsigned for the Store to sign.
2. **A Store app must not update itself.** Settled 2026-09-28: the Store build
   is compiled without `tauri-plugin-updater`, and the release script refuses an
   executable that still contains it.
3. **MSIX runs the app in a container with a virtualized filesystem.** Liatir
   downloads and executes managed binaries, creates Python virtual environments
   and installs Runtime Boxes. That is precisely the behaviour that has to be
   validated inside an MSIX container, and reviewed against Store certification
   policy, before this route is chosen. This is the real risk of the decision —
   larger than the certificate it saves.

   **Tested 2026-12-09.** `ui.yml` and `command-line.yml` each gained a leg that installs a signed
   test MSIX (`scripts/install-store-test-package.mjs`) and drives that installed app. Its first run
   (UI run 48432759354) found what 1.1.0's MSIX does on a real machine: WSL2 cannot run or read
   anything under `C:\Program Files\WindowsApps`, so no Native Tool started; and Windows redirected
   the app's writes to AppData into a private per-package copy that `ssh-keygen`, WSL2, Python and
   Node never see, so servers could not be added and Plugins failed. Fixed in `2879894a`: the
   manifest turns write virtualization off (`desktop6:FileSystemWriteVirtualization`, which needs
   the restricted capability `unvirtualizedResources`), and the app hands WSL2 verified copies of
   its resources under its data folder. UI run 48439149246 and server run 48439151771 then passed
   on the Store package. The Store refused that package-wide switch on 2026-12-21; the manifest now
   excludes only Liatir's two folders, and the justification for Partner Center is in
   [the refusal](#store-refusal-of-unvirtualizedresources-2026-12-21).

Until those are settled, the Windows evidence in Gate 7 stands for what it is:
a locally built, unsigned NSIS installer with a proven silent install and
uninstall. It is not evidence for a Store submission.

## Close condition

This gate closes only when every platform claimed by the beta has, on a clean
machine, a signed and distributable package, a proven install, and a real signed
A-to-B update after which pre-existing scientific data reopens intact.

## Stop rules

Do not create a release, publish artifacts, submit to any store, dispatch GPU
workflows or run heavy AI tests without a new explicit authorization. Do not
weaken a signature, notarization or countersignature requirement to turn local
packaging into a release claim.
