# Registering the `.lia` media type with IANA

Status on 2026-12-04: **draft ready, not submitted.** The name and its rationale
are in the [decision](../../decisions/lia-file-type.md).

## Steps

1. Make sure <https://liatir.com/plugins/format> is live and states the media
   type. `docs/plugins/format.md` gained that paragraph on 2026-12-04, and the
   registration cites this page as its specification. The site's guides also
   name the Plugin command `lia`, so deploy it only after `@liatir/cli` 2.0 is
   on npm; see [current status](../current.md).
2. A maintainer submits the template below through IANA's form,
   <https://www.iana.org/form/media-types>. The form needs a real contact name and
   email, and these become public in the registry. That is why the agent did not
   submit it.
3. Answer the designated expert's review on the `media-types@iana.org` list.
   Vendor-tree registrations get a light review; expect questions, not a
   rejection.
4. When IANA publishes the entry, record the date and the registry link here,
   then move this file to `history/`.

## Template

```text
Type name: application

Subtype name: vnd.liatir.plugin+zip

Required parameters: N/A

Optional parameters: N/A

Encoding considerations: binary

Security considerations:
  The content is a ZIP archive holding a JSON manifest and executable code:
  JavaScript for Node.js, Python or R source, WebAssembly modules, or native
  executables for named platforms. Receiving or opening the file must not
  execute any of it. Liatir imports a bundle by reading its manifest, runs it
  only when the user asks, and requires a separate explicit authorization, bound
  to the SHA-256 of the complete bundle, before running a native executable.
  A bundle may carry an Ed25519 signature over a canonical digest of every
  other entry. When present it is verified before execution, and a bundle whose
  signature is incomplete or invalid is rejected. A valid signature identifies
  the signing key; it does not establish that the code is safe.
  Processors must reject entries with absolute or parent-relative paths,
  symbolic links and duplicate entries, and must bound the compressed and
  expanded size (Liatir: 512 MiB and 1 GiB). The considerations for
  application/zip also apply. The type provides no confidentiality or privacy
  services.

Interoperability considerations:
  A standard ZIP archive (PKWARE APPNOTE). An entry named "_sig" contains the
  ASCII text "LIATIR/1", which identifies the format and its version. Generic ZIP
  tools can list and extract the contents.

Published specification: https://liatir.com/plugins/format

Applications that use this media type:
  Liatir, a desktop application for bioinformatics analysis, which imports and
  runs these bundles; and @liatir/cli, the command-line tool that builds them.

Fragment identifier considerations: N/A

Additional information:
  Deprecated alias names for this type: N/A (application/x-liatir appeared only
    in a development build configuration and was never released)
  Magic number(s): 50 4B 03 04 at offset 0 (ZIP local file header)
  File extension(s): .lia
  Macintosh file type code(s): none. Uniform Type Identifier com.liatir.plugin,
    conforming to public.zip-archive.

Person & email address to contact for further information: <maintainer to fill>

Intended usage: COMMON

Restrictions on usage: None

Author: <maintainer to fill>

Change controller: <maintainer to fill, e.g. the Liatir project>
```
