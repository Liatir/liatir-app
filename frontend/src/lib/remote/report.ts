/** Where the files of a run are on the server, and where they are on this computer. */
import type { LiatirFileArtifact, LiatirRemoteReport } from '@liatir/core';

/** The output files that are in none of the runs' folders, with a place for each in the run's own. */
export function filesElsewhere(
  files: Pick<LiatirFileArtifact, 'path'>[],
  runsRoot: string,
  runId: string,
): LiatirRemoteReport['elsewhere'] {
  const paths = files.map(({ path }) => path).filter((path) => path.startsWith('/') && !path.startsWith(`${runsRoot}/`));
  return [...new Set(paths)].map((path, index) => ({ path, as: `${runId}/files/${index + 1}/${path.split('/').pop()}` }));
}

/** Changes the server's paths in a text to the ones on this computer, whose folder of runs is `here`. */
export function localPaths(
  { runsRoot, elsewhere }: Pick<LiatirRemoteReport, 'runsRoot' | 'elsewhere'>,
  here: string,
): (text: string) => string {
  // The longest first: one path may be the beginning of another.
  const moved = [...elsewhere].sort((a, b) => b.path.length - a.path.length);
  return (text) => moved
    .reduce((changed, { path, as }) => changed.replaceAll(path, `${runsRoot}/${as}`), text)
    .replaceAll(`${runsRoot}/`, `${here}/`);
}
