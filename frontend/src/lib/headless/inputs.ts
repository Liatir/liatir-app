/**
 * How `liatir run` names things and reads `--input <name>=<value>`.
 *
 * A run takes the same input contract Local MCP uses (`mcp/pipeline-inputs.ts`): one descriptor per
 * value a step or pipeline leaves open. These functions give each descriptor a name a person can
 * type, and turn typed text into the values that contract accepts. They touch no store, so the
 * command line is tested without an app.
 */
import type {
  LiatirHeadlessInput,
  LiatirHeadlessInputReport,
  LiatirMcpPipelineInputDescriptor,
  LiatirMcpPipelineInputValue,
} from '@liatir/core';

/** A mistake on the command line: it exits with the usage status rather than as a failed run. */
export class UsageError extends Error {}

/**
 * The name each input is given on the command line, by descriptor id: the field's own key when no
 * other input shares it, then `<step>.<key>`, then `<node id>.<key>`. A variable is named by its
 * label, which is how it reads in the pipeline.
 */
export function inputNames(descriptors: LiatirMcpPipelineInputDescriptor[]): Map<string, string> {
  const candidates = [
    (d: LiatirMcpPipelineInputDescriptor) => d.source === 'variable' ? d.nodeLabel : d.fieldKey,
    (d: LiatirMcpPipelineInputDescriptor) => `${d.nodeLabel}.${d.fieldKey}`,
    (d: LiatirMcpPipelineInputDescriptor) => `${d.nodeId}.${d.fieldKey}`,
  ];
  const names = new Map<string, string>();
  for (const descriptor of descriptors) {
    const unique = candidates.find((name) =>
      descriptors.filter((other) => name(other).toLowerCase() === name(descriptor).toLowerCase()).length === 1,
    ) ?? candidates[candidates.length - 1];
    names.set(descriptor.id, unique(descriptor));
  }
  return names;
}

/** What a run was given: values ready for the contract, and files still to add to Data. */
export interface ParsedInputs {
  values: Record<string, LiatirMcpPipelineInputValue>;
  /** Absolute path of each file input, by descriptor id. */
  files: Map<string, string>;
}

export function parseInputs(
  descriptors: LiatirMcpPipelineInputDescriptor[],
  given: LiatirHeadlessInput[],
  cwd: string,
): ParsedInputs {
  const names = inputNames(descriptors);
  const byName = new Map(descriptors.map((d) => [names.get(d.id)!.toLowerCase(), d]));
  const parsed: ParsedInputs = { values: {}, files: new Map() };
  for (const input of given) {
    const descriptor = byName.get(input.name.toLowerCase());
    if (!descriptor) {
      const known = descriptors.map((d) => names.get(d.id)).join(', ');
      throw new UsageError(known
        ? `There is no input named "${input.name}". The inputs are: ${known}.`
        : `"${input.name}" is not an input: this takes none.`);
    }
    if (descriptor.id in parsed.values || parsed.files.has(descriptor.id)) {
      throw new UsageError(`The input "${input.name}" was given twice.`);
    }
    if (descriptor.type === 'file') {
      if (!input.value.trim()) throw new UsageError(`The input "${input.name}" needs a file path.`);
      parsed.files.set(descriptor.id, resolvePath(cwd, input.value));
    } else {
      parsed.values[descriptor.id] = scalar(descriptor, input);
    }
  }
  return parsed;
}

function scalar(descriptor: LiatirMcpPipelineInputDescriptor, input: LiatirHeadlessInput): LiatirMcpPipelineInputValue {
  if (descriptor.type === 'number') {
    const value = Number(input.value);
    if (!input.value.trim() || !Number.isFinite(value)) {
      throw new UsageError(`The input "${input.name}" must be a number, not "${input.value}".`);
    }
    return value;
  }
  if (descriptor.type === 'boolean') {
    const value = input.value.trim().toLowerCase();
    if (value !== 'true' && value !== 'false') {
      throw new UsageError(`The input "${input.name}" must be true or false, not "${input.value}".`);
    }
    return value === 'true';
  }
  return input.value;
}

/** An absolute path for `path` as typed in `cwd`, on Linux, where the command line runs. */
export function resolvePath(cwd: string, path: string): string {
  const segments: string[] = [];
  for (const segment of (path.startsWith('/') ? path : `${cwd}/${path}`).split('/')) {
    if (segment === '..') segments.pop();
    else if (segment && segment !== '.') segments.push(segment);
  }
  return `/${segments.join('/')}`;
}

/** Something a name can select, such as a tool or a saved pipeline. */
export interface Named<T> {
  /** Names it answers to, compared without regard to case. */
  names: string[];
  /** How it is described when a name matches several things. */
  description: string;
  value: T;
}

export function findByName<T>(candidates: Named<T>[], name: string, listCommand: string): T {
  const wanted = name.trim().toLowerCase();
  const matches = candidates.filter((candidate) => candidate.names.some((n) => n.toLowerCase() === wanted));
  if (matches.length === 1) return matches[0].value;
  if (matches.length === 0) {
    throw new UsageError(`Nothing is named "${name}". \`${listCommand}\` shows the names.`);
  }
  throw new UsageError(
    `"${name}" names more than one thing: ${matches.map((m) => m.description).join(', ')}. Rename one in the app.`,
  );
}

/** The inputs `liatir help` lists, as its JSON gives them. */
export function inputReports(descriptors: LiatirMcpPipelineInputDescriptor[]): LiatirHeadlessInputReport[] {
  const names = inputNames(descriptors);
  return descriptors.map((d) => ({
    name: names.get(d.id)!,
    label: d.label,
    type: d.type,
    required: d.required,
    ...(d.source !== 'variable' && d.nodeLabel ? { step: d.nodeLabel } : {}),
    ...(d.description ? { description: d.description } : {}),
    ...(d.accept?.length ? { accept: d.accept } : {}),
    ...(d.options?.length ? { choices: d.options.map((o) => o.value) } : {}),
  }));
}

/** The inputs section of `liatir help`, one line per input. */
export function describeInputs(inputs: LiatirHeadlessInputReport[]): string[] {
  if (inputs.length === 0) return ['  None.'];
  const width = Math.max(...inputs.map((input) => input.name.length));
  return inputs.map((input) => {
    const facts = [
      input.type === 'string' ? 'text' : input.type,
      input.required ? 'required' : 'optional',
      ...(input.accept ? [input.accept.join(' ')] : []),
    ];
    const choices = input.choices ? ` One of: ${input.choices.join(', ')}.` : '';
    const about = input.description ? ` ${input.description}` : '';
    // A name such as `FastQC.reads` already says its step.
    const step = input.step && !input.name.startsWith(`${input.step}.`) ? ` (${input.step})` : '';
    return `  ${input.name.padEnd(width)}  ${input.label}${step}: ${facts.join(', ')}.${about}${choices}`;
  });
}
