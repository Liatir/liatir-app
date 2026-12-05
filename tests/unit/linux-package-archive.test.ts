import { describe, expect, it } from 'vitest';

import { DEFAULT_BASE_URL, aptSources, rpmRepo } from '../../scripts/linux-package-archive.mjs';

const KEY = [
  '-----BEGIN PGP PUBLIC KEY BLOCK-----',
  '',
  'mQINBGZ0bGlhdGlyAQ',
  'abc=',
  '-----END PGP PUBLIC KEY BLOCK-----',
  '',
].join('\n');

describe('Linux package archive', () => {
  it('embeds the key in the apt source, a blank line as " ."', () => {
    expect(aptSources(DEFAULT_BASE_URL, KEY)).toBe([
      'Types: deb',
      'URIs: https://updates.liatir.com/apt',
      'Suites: stable',
      'Components: main',
      'Architectures: amd64',
      'Signed-By:',
      ' -----BEGIN PGP PUBLIC KEY BLOCK-----',
      ' .',
      ' mQINBGZ0bGlhdGlyAQ',
      ' abc=',
      ' -----END PGP PUBLIC KEY BLOCK-----',
      '',
    ].join('\n'));
  });

  it('checks both the repository and package signatures for dnf and zypper', () => {
    const repo = rpmRepo('http://localhost:8000');
    expect(repo).toContain('baseurl=http://localhost:8000/rpm\n');
    expect(repo).toContain('gpgkey=http://localhost:8000/liatir.asc\n');
    expect(repo).toContain('gpgcheck=1\n');
    expect(repo).toContain('repo_gpgcheck=1\n');
    expect(repo).toContain('autorefresh=1\n');
  });
});
