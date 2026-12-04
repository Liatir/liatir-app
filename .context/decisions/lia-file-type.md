# The `.lia` file type and opening it from the operating system

Decided on 2026-12-04.

## Decision

**A `.lia` file has the media type `application/vnd.liatir.plugin+zip`** and, on
macOS, the type identifier `com.liatir.plugin`, conforming to
`public.zip-archive`. The `vnd.` tree is IANA's vendor registry; `+zip` tells
generic software the content is a ZIP archive, which it is. The type is being
registered with IANA; the submission is tracked in
[the registration plan](../state/roadmap/lia-media-type-registration.md).

**Opening a `.lia` imports it.** Every build associates the extension with
Liatir as its owner, in the viewer role, because Liatir never writes the file. The
three Tauri templates carry the same association, and
`tests/unit/desktop-release-contract.test.ts` fails if they drift. Until this
decision only the local development template had it, so a double-click did
nothing on a released build. Even there the app ignored the file, because nothing
read it.

The path reaches the app differently on each system, and all routes end in one
queue (`src-tauri/src/bridge/open_files.rs`):

- Windows and Linux pass it as a launch argument. If Liatir is already running,
  the second launch forwards its arguments through single-instance.
- Linux launchers may pass a `file://` URL. The desktop entry uses `%U`, because
  Liatir also handles `liatir://` links.
- macOS sends a `RunEvent::Opened`, at launch and while the app runs.

The main window drains the queue at startup and on every `app:open-files` event
(`frontend/src/lib/stores/opened-plugin-files.ts`). It imports through the same
`importFromPath` as the Plugins page, then opens the Plugin's page if a
workspace is open. Plugins are app-wide, so a file is imported even before one
exists. Draining is the only read, so a file is imported once. The standalone
Quenta window never drains, so it cannot take a file away from the main one.
Importing reads the manifest only; running still needs an explicit action, and a
Native Plugin still needs its separate executable permission.

**Each package registers the type its own way.** NSIS and macOS take it from
`bundle.fileAssociations`. The Store package gets a `windows.fileTypeAssociation`
in `scripts/desktop-msix.mjs`, since a packaged app's own registry writes never
reach the shell. Linux needs the type defined, or the desktop sniffs a `.lia` as
a plain ZIP. The deb and rpm packages install `src-tauri/linux/liatir-mime.xml`
to `/usr/share/mime/packages/liatir.xml`, and the distribution's shared-mime-info
triggers rebuild the database. The Tauri bundler does not write that file itself.
An AppImage installs nothing system-wide, so it gets no association.

## What was rejected

**Keeping `application/x-liatir`.** The `x-` prefix marks an unregistered type
and has been deprecated since RFC 6648. It cannot be registered.

**`application/vnd.liatir.plugin` without `+zip`.** It would hide from generic
tools that the content is a ZIP archive.

**Reserving the extension.** No registry reserves file extensions. `.lia` is
already used for P-CAD/Altium ASCII libraries. The registered media type and the
macOS type identifier are what tell the two apart.
