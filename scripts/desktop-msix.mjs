/**
 * Assemble the Microsoft Store MSIX package from an already compiled Windows executable.
 *
 * Tauri does not emit MSIX, so the package layout is built here from the same inputs the NSIS
 * installer uses: the executable plus every resource declared in the generated tauri.conf.json.
 * Tauri resolves resources next to the executable on Windows, so they sit beside it in the package
 * root. The package is left unsigned: the Store signs what it certifies.
 */

import { execFileSync, spawnSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { localNodeCliInvocation } from './node-cli.mjs';

/** The crate's default features but the in-app updater: the Store updates the app itself. */
export function storeFeatures(tauriRoot) {
  const metadata = JSON.parse(execFileSync('cargo', ['metadata', '--no-deps', '--format-version', '1'], {
    cwd: tauriRoot,
    encoding: 'utf8',
  }));
  const crate = metadata.packages.find((entry) => entry.name === 'liatir');
  if (!crate) throw new Error('The liatir crate is missing from cargo metadata');
  return crate.features.default.filter((feature) => feature !== 'tauri-plugin-updater');
}

/**
 * Store tile images `tauri icon` generates; the manifest references exactly these. The large square
 * tile is left out: the manifest schema then demands a wide one too, which `tauri icon` does not make.
 */
const ASSETS = ['StoreLogo.png', 'Square44x44Logo.png', 'Square71x71Logo.png', 'Square150x150Logo.png'];

/** The Store requires a four-part numeric version whose last part is 0. */
export function msixVersion(appVersion) {
  if (!/^\d+\.\d+\.\d+$/.test(appVersion)) {
    throw new Error(`MSIX needs a numeric X.Y.Z version, got '${appVersion}'`);
  }
  return `${appVersion}.0`;
}

function escapeXml(value) {
  return String(value).replace(/[<>&'"]/g, (character) => `&#${character.charCodeAt(0)};`);
}

/** `dataFolder` is the app identifier, which Tauri names the app's folder after in both AppData roots. */
export function msixManifest({ identity, version, displayName, executable, dataFolder, schemes, fileAssociations, executionAlias }) {
  const protocols = schemes.map((scheme) => `
        <uap:Extension Category="windows.protocol">
          <uap:Protocol Name="${escapeXml(scheme)}" />
        </uap:Extension>`).join('');
  // The package's own name for an association must be lowercase; the first extension is.
  const fileTypes = fileAssociations.map((association) => `
        <uap:Extension Category="windows.fileTypeAssociation">
          <uap:FileTypeAssociation Name="${escapeXml(association.ext[0].toLowerCase())}">
            <uap:DisplayName>${escapeXml(association.name ?? association.ext[0])}</uap:DisplayName>
            <uap:SupportedFileTypes>${association.ext.map((ext) => `
              <uap:FileType${association.mimeType ? ` ContentType="${escapeXml(association.mimeType)}"` : ''}>.${escapeXml(ext)}</uap:FileType>`).join('')}
            </uap:SupportedFileTypes>
          </uap:FileTypeAssociation>
        </uap:Extension>`).join('');
  // Only the package the tests install has one. Started through it, the app runs in its package
  // with the caller's environment and output, which the tests need and the Start menu gives none of.
  const alias = executionAlias ? `
        <uap3:Extension Category="windows.appExecutionAlias">
          <uap3:AppExecutionAlias>
            <desktop:ExecutionAlias Alias="${escapeXml(executionAlias)}" />
          </uap3:AppExecutionAlias>
        </uap3:Extension>` : '';
  // Deep links and file types are registered by the manifest here: a packaged app's own registry
  // writes are virtualized and would never reach the shell.
  const extensions = protocols || fileTypes || alias ? `
      <Extensions>${protocols}${fileTypes}${alias}
      </Extensions>` : '';
  return `<?xml version="1.0" encoding="utf-8"?>
<Package
  xmlns="http://schemas.microsoft.com/appx/manifest/foundation/windows10"
  xmlns:uap="http://schemas.microsoft.com/appx/manifest/uap/windows10"
  xmlns:uap3="http://schemas.microsoft.com/appx/manifest/uap/windows10/3"
  xmlns:uap10="http://schemas.microsoft.com/appx/manifest/uap/windows10/10"
  xmlns:desktop="http://schemas.microsoft.com/appx/manifest/desktop/windows10"
  xmlns:desktop6="http://schemas.microsoft.com/appx/manifest/desktop/windows10/6"
  xmlns:virtualization="http://schemas.microsoft.com/appx/manifest/virtualization/windows10"
  xmlns:rescap="http://schemas.microsoft.com/appx/manifest/foundation/windows10/restrictedcapabilities"
  IgnorableNamespaces="uap uap10 desktop6 virtualization rescap">
  <Identity Name="${escapeXml(identity.name)}" Publisher="${escapeXml(identity.publisher)}" Version="${version}" ProcessorArchitecture="x64" />
  <Properties>
    <DisplayName>${escapeXml(displayName)}</DisplayName>
    <PublisherDisplayName>${escapeXml(identity.publisherDisplayName)}</PublisherDisplayName>
    <Logo>Assets\\StoreLogo.png</Logo>
    <!-- Otherwise Windows keeps what the app writes in its two AppData folders apart, out of sight
         of every other program: WSL2 with the native tools, ssh with the key of a server, the
         Plugins and the person's own programs, all of which use those files. Only these two folders
         are excluded; the rest of AppData stays virtualized, which is what the Store's review of
         unvirtualizedResources asks for. Windows versions that cannot exclude a single folder
         ignore the virtualization element and honour only the older, package-wide desktop6 one. -->
    <desktop6:FileSystemWriteVirtualization>disabled</desktop6:FileSystemWriteVirtualization>
    <virtualization:FileSystemWriteVirtualization>
      <virtualization:ExcludedDirectories>
        <virtualization:ExcludedDirectory>$(KnownFolder:RoamingAppData)\\${escapeXml(dataFolder)}</virtualization:ExcludedDirectory>
        <virtualization:ExcludedDirectory>$(KnownFolder:LocalAppData)\\${escapeXml(dataFolder)}</virtualization:ExcludedDirectory>
      </virtualization:ExcludedDirectories>
    </virtualization:FileSystemWriteVirtualization>
  </Properties>
  <Resources>
    <Resource Language="en-us" />
  </Resources>
  <Dependencies>
    <TargetDeviceFamily Name="Windows.Desktop" MinVersion="10.0.19041.0" MaxVersionTested="10.0.26100.0" />
  </Dependencies>
  <Capabilities>
    <rescap:Capability Name="runFullTrust" />
    <rescap:Capability Name="unvirtualizedResources" />
  </Capabilities>
  <Applications>
    <Application Id="Liatir" Executable="${escapeXml(executable)}" uap10:RuntimeBehavior="packagedClassicApp" uap10:TrustLevel="mediumIL">
      <uap:VisualElements DisplayName="${escapeXml(displayName)}" Description="${escapeXml(displayName)}" BackgroundColor="transparent" Square150x150Logo="Assets\\Square150x150Logo.png" Square44x44Logo="Assets\\Square44x44Logo.png">
        <uap:DefaultTile Square71x71Logo="Assets\\Square71x71Logo.png" />
      </uap:VisualElements>${extensions}
    </Application>
  </Applications>
</Package>
`;
}

/** Newest x64 copy of a Windows SDK tool; the SDK installs one directory per version. */
export function windowsSdkTool(name) {
  const bin = join(process.env['ProgramFiles(x86)'] ?? 'C:\\Program Files (x86)', 'Windows Kits', '10', 'bin');
  const versions = existsSync(bin) ? readdirSync(bin).filter((entry) => /^10\./.test(entry)) : [];
  versions.sort((left, right) => left.localeCompare(right, undefined, { numeric: true }));
  for (const version of versions.reverse()) {
    const tool = join(bin, version, 'x64', name);
    if (existsSync(tool)) return tool;
  }
  throw new Error(`${name} was not found in the Windows SDK under ${bin}`);
}

function run(command, args, cwd) {
  const result = spawnSync(command, args, { cwd, stdio: 'inherit', shell: false });
  if (result.error) throw result.error;
  if (result.status !== 0) throw new Error(`${command} exited with ${result.status ?? result.signal}`);
}

/**
 * Builds the package beside the compiled `executable` and returns its path. `executionAlias` is for
 * the package the tests install alone.
 */
export function assembleMsix({ root, appVersion, identity, executable, executionAlias }) {
  const tauriRoot = join(root, 'src-tauri');
  const config = JSON.parse(readFileSync(join(tauriRoot, 'tauri.conf.json'), 'utf8'));
  const buildDir = dirname(executable);
  const layout = join(buildDir, 'msix-layout');
  const outputDir = join(buildDir, 'bundle', 'msix');
  rmSync(layout, { recursive: true, force: true });
  mkdirSync(join(layout, 'Assets'), { recursive: true });
  mkdirSync(outputDir, { recursive: true });

  const executableName = 'liatir.exe';
  cpSync(executable, join(layout, executableName));
  for (const [source, target] of Object.entries(config.bundle.resources ?? {})) {
    cpSync(join(tauriRoot, source), join(layout, target), { recursive: true });
  }

  const icons = mkdtempSync(join(tmpdir(), 'liatir-msix-icons-'));
  try {
    const tauri = localNodeCliInvocation('@tauri-apps/cli/tauri.js', [
      'icon', join(tauriRoot, 'icons', 'icon.png'), '--output', icons,
    ]);
    run(tauri.command, tauri.args, root);
    for (const asset of ASSETS) cpSync(join(icons, asset), join(layout, 'Assets', asset));
  } finally {
    rmSync(icons, { recursive: true, force: true });
  }

  writeFileSync(join(layout, 'AppxManifest.xml'), msixManifest({
    identity,
    version: msixVersion(appVersion),
    displayName: config.productName,
    executable: executableName,
    dataFolder: config.identifier,
    schemes: config.plugins?.['deep-link']?.desktop?.schemes ?? [],
    fileAssociations: config.bundle.fileAssociations ?? [],
    executionAlias,
  }));

  const makepri = windowsSdkTool('makepri.exe');
  run(makepri, ['createconfig', '/cf', 'priconfig.xml', '/dq', 'en-US', '/o'], layout);
  run(makepri, ['new', '/pr', layout, '/cf', join(layout, 'priconfig.xml'), '/o'], layout);
  rmSync(join(layout, 'priconfig.xml'));

  const msix = join(outputDir, `Liatir_${appVersion}_x64.msix`);
  run(windowsSdkTool('makeappx.exe'), ['pack', '/d', layout, '/p', msix, '/o'], root);
  return msix;
}
