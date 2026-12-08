/** What `liatir status` prints. */
import type { LiatirHeadlessCommand, LiatirHeadlessCommandReport, LiatirHeadlessStatusJson } from '@liatir/core';

/** A name as it is typed in a command, in quotes when it needs them. */
export function quote(name: string): string {
  return /^[\w.:/-]+$/.test(name) ? name : `"${name.replaceAll('"', '\\"')}"`;
}

/** A command by its words and what it acts on, such as `run fastqc`, without its inputs. */
export function describeCommand(command: LiatirHeadlessCommand): string {
  const words = command.command.replace('-', ' ');
  if ('name' in command) return `${words} ${quote(command.name)}`;
  if ('file' in command) return `${words} ${quote(command.file)}`;
  return words;
}

function ago(since: string, now: number): string {
  const seconds = Math.max(0, Math.floor((now - Date.parse(since)) / 1000));
  if (seconds < 60) return `${seconds} s ago`;
  const minutes = Math.floor(seconds / 60);
  return minutes < 60 ? `${minutes} min ago` : `${Math.floor(minutes / 60)} h ${minutes % 60} min ago`;
}

/** How a waiting command or run says what it waits for. */
const WAITS: Record<NonNullable<LiatirHeadlessCommandReport['waitingFor']>, string> = {
  turn: 'waits for its turn',
  workspace: 'waits for the commands in another workspace to finish',
  environment: 'waits for the commands from another environment, such as another PATH, to finish',
  'ai-model': 'waits for another AI Model to finish',
};

/** The status as a person reads it. With no command it is what `command_client.rs` prints when no Liatir runs. */
export function statusText({ workspace, commands }: LiatirHeadlessStatusJson, now: number): string {
  if (commands.length === 0) return 'No command is running.';
  const width = Math.max(...commands.map((report) => report.command.length));
  const group = (state: LiatirHeadlessCommandReport['state'], heading: string) => {
    const reports = commands.filter((report) => report.state === state);
    if (reports.length === 0) return [];
    return [heading, ...reports.map((report) => [
      `  ${report.command.padEnd(width)}  ${state === 'running' ? 'started' : 'arrived'} ${ago(report.since, now)}`,
      ...(report.step ? [`at ${report.step}`] : []),
      ...(report.waitingFor ? [WAITS[report.waitingFor]] : []),
    ].join(', '))];
  };
  return [
    ...group('running', workspace === undefined ? 'Running:' : `Running in the workspace "${workspace}":`),
    ...group('waiting', 'Waiting:'),
  ].join('\n');
}
