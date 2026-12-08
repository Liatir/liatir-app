import type { LiatirRemoteError } from '@liatir/core';

/** What a failed `lia_remote_*` command, or anything else that was thrown, says went wrong. */
export function remoteError(error: unknown): LiatirRemoteError {
  if (error && typeof error === 'object' && 'kind' in error && 'message' in error) return error as LiatirRemoteError;
  return { kind: 'failed', message: error instanceof Error ? error.message : String(error) };
}
