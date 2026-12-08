import { describe, expect, it } from 'vitest';
import { filesElsewhere, localPaths } from '../../frontend/src/lib/remote/report';

const runsRoot = '/srv/data/workspaces/w/runs';

describe('the files of a run on a server', () => {
  const elsewhere = filesElsewhere([
    { path: `${runsRoot}/step/output/a.txt` },
    { path: '/srv/data/Results/Counter/a' },
    { path: '/srv/data/Results/Counter/a.txt' },
    { path: '/srv/data/Results/Counter/a' },
    { path: 'relative.txt' },
  ], runsRoot, 'run');

  it('come back even from outside the runs\' folders, each once', () => {
    expect(elsewhere).toEqual([
      { path: '/srv/data/Results/Counter/a', as: 'run/files/1/a' },
      { path: '/srv/data/Results/Counter/a.txt', as: 'run/files/2/a.txt' },
    ]);
  });

  it('are found on this computer', () => {
    const local = localPaths({ runsRoot, elsewhere }, 'C:\\data/runs');
    expect(local(`${runsRoot}/step/output/a.txt`)).toBe('C:\\data/runs/step/output/a.txt');
    expect(local('/srv/data/Results/Counter/a')).toBe('C:\\data/runs/run/files/1/a');
    expect(local('wrote /srv/data/Results/Counter/a.txt')).toBe('wrote C:\\data/runs/run/files/2/a.txt');
    expect(local('/srv/other')).toBe('/srv/other');
  });
});
