# Commands

Every command the `liatir` command line understands. They run on Linux only; see
[Terminal and servers](./overview) for how they work, the display they need, and their
exit statuses.

`liatir --help` prints this list in short. Every command takes `--json`, which
prints its outcome as one JSON document for a script to read; see
[JSON output](./overview#json-output). Each command below says what its
document contains. `--json` arrives with the next release; Liatir 1.1.0 does not
accept it yet.

Names are matched without regard to case. A name with spaces goes in quotes:
`liatir run "Nightly QC"`.

A command started while others run waits for its turn and says so; see
[Several commands at once](./overview#several-commands-at-once).

## `liatir run`

```text
liatir run <name> [--workspace <name>] [--input <name>=<value>]... [--install-xvfb] [--json]
```

Runs one thing and waits until it ends. `<name>` is any name
[`liatir list`](#liatir-list) shows:

- a Native Tool or an AI Tool, by its id, such as `fastqc`;
- a Plugin, a Python Script or an External Workflow, by its name as the app
  shows it;
- a pipeline saved in the workspace, by its name.

A single tool runs on its own, as a one-step run: there is no pipeline to build.
A pipeline runs exactly as **Run** in the app runs it.

**Inputs.** Give each value the tool or pipeline needs with
`--input <name>=<value>`, once per input. [`liatir help <name>`](#liatir-help)
lists the inputs and their names. A value is read by the input's type:

| Type | Value |
| --- | --- |
| file | A path, absolute or relative to the current directory. The file is added to the workspace's Data, as adding it in the app does. |
| number | A number, such as `8` or `0.05`. |
| true or false | `true` or `false`. |
| text | Any text. If the input has a fixed list of choices, one of them. |

An input you leave out keeps the value saved in the pipeline, or the tool's
default. A required input with neither is an error, reported before anything
runs.

An input is named by its key, such as `input` for FastQC's file. In a pipeline
where two steps have an input with the same key, the name includes the step:
`FastQC.input`. A pipeline variable is named by its label.

**Output.** The command prints the workspace, then each step as it starts and
as it ends — a step that takes less than half a second only shows that it is
done — then the path of each file the run produced:

```text
$ liatir run fastqc --input input=sample.fastq
Running FastQC in the workspace "Project A".
  FastQC: done after 78 ms
Done. The Result is in Liatir's Results, run ac10df52-d0c1-4709-9818-1bcc06cc601c.
```

The Result stays in the workspace: open the app later to see it as if you had
run it there.

**Flags.**

- `--workspace <name>`: the workspace to run in, created if it does not exist.
  Without it, the workspace opened last.
- `--input <name>=<value>`: one input, as described above. Repeat it for each.
- `--install-xvfb`: on a machine with no display, install Xvfb without asking
  if it is missing. See [A display, and Xvfb](./overview#a-display-and-xvfb).
- `--json`: print the outcome as JSON instead.

It exits with status 0 when the run is done, 1 when it fails, and 2 when the
command line is wrong.

**With `--json`**, the document holds `status`, `workspace` and `run`:

| Field | Value |
| --- | --- |
| `run.id` | The run's id, the one its Result carries in the app. |
| `run.name` | What ran. |
| `run.status` | `done`, or how it ended otherwise, such as `error`. |
| `run.error` | Why it failed, when it did. |
| `run.steps` | Each step, sub-pipeline steps included: its `name`, `status`, `durationMs` when it ended, and `error` when it failed. |
| `run.outputs` | Each file the run produced: its `label` and absolute `path`. |

A run that started and failed prints the same document, with status 1 and an
`error`, because its Result exists.

## `liatir help`

```text
liatir help <name> [--workspace <name>] [--install-xvfb] [--json]
```

Shows what `<name>` is and the inputs `liatir run <name>` takes: for each, its
name, its type, whether it is required, the file types it accepts and the
choices it allows.

```text
$ liatir help fastqc
FastQC (Tool)
Quality-control report for FASTQ files (runs in-app via WASM).

Inputs:
  input  FASTQ file (FastQC): file, required, fastq fastq.gz fq fq.gz.

Run it with: liatir run fastqc --input <name>=<value>
```

**Flags.**

- `--workspace <name>`: the workspace whose Plugins, Scripts and pipelines to
  look in, created if it does not exist. Without it, the workspace opened last.
- `--install-xvfb`: install Xvfb without asking if it is needed and missing.
- `--json`: print the description as JSON instead.

`liatir help` with no name, like `liatir --help`, lists the commands.

**With `--json`**, the document holds `status`, `workspace`, `name` (the name
to type), `label`, `kind` (`tool`, `ai-tool`, `plugin`, `script`,
`external-workflow` or `pipeline`), `description` when there is one, and
`inputs`. Each input has:

| Field | Value |
| --- | --- |
| `name` | The name `--input` takes. |
| `label` | The input as the app labels it. |
| `type` | `file`, `string`, `number` or `boolean`. |
| `required` | `true` or `false`. |
| `step` | The step it belongs to; absent for a pipeline variable. |
| `description` | What it is, when the tool says. |
| `accept` | The file types a file input accepts. |
| `choices` | The only values it allows, when there is a fixed list. |

## `liatir list`

```text
liatir list [--workspace <name>] [--install-xvfb] [--json]
```

Lists everything `liatir run` can run in the workspace, grouped as Tools, AI
Tools, Plugins, Scripts, External Workflows and Pipelines, with the name to type
first. It ends with the AI Models, marking those that are installed.

**Flags.**

- `--workspace <name>`: the workspace to list, created if it does not exist.
  Without it, the workspace opened last.
- `--install-xvfb`: install Xvfb without asking if it is needed and missing.
- `--json`: print the list as JSON instead.

**With `--json`**, the document holds `status`, `workspace`, `runnables` and
`models`. Each of the `runnables` has the `name` to type, a `label` and a `kind`,
as [`liatir help`](#liatir-help) gives them. Each of the `models` has the `name`
to give `liatir models install` and a model input, a `label`, and `installed`,
`true` or `false`.

## `liatir models install`

```text
liatir models install <name> [--install-xvfb] [--json]
```

Downloads and installs an AI Model, by the id or the name `liatir list` shows,
such as `liatir models install bowang-scgpt-whole-human`. It prints the
download's progress every 10%, then `Installed <model>.` This is the only
command that needs the internet; once installed, a model runs offline. An AI
Model is shared by every workspace.

**Flags.**

- `--install-xvfb`: install Xvfb without asking if it is needed and missing.
- `--json`: print the outcome as JSON instead, without the progress.

**With `--json`**, the document holds `status`, `model`, with the model's
`name`, `label` and `installed`, and `alreadyInstalled`: `true` when the model
was installed before and nothing was downloaded.

## `liatir plugins import`

```text
liatir plugins import <file.lia> [--install-xvfb] [--json]
```

Imports a Plugin from its `.lia` file, as opening the file in the app does.
Plugins are shared by every workspace. Afterwards `liatir list` shows it, and
`liatir run` runs it by its name.

**Flags.**

- `--install-xvfb`: install Xvfb without asking if it is needed and missing.
- `--json`: print the outcome as JSON instead.

**With `--json`**, the document holds `status` and `plugin`, with the Plugin's
`name`.

## `liatir pipelines import`

```text
liatir pipelines import <file> [--workspace <name>] [--install-xvfb] [--json]
```

Imports a pipeline from a file exported with **Export** on the Pipelines page of
the app, so a pipeline built on one computer runs on another. Afterwards
`liatir run` runs it by its name.

**Flags.**

- `--workspace <name>`: the workspace to import into, created if it does not
  exist. Without it, the workspace opened last.
- `--install-xvfb`: install Xvfb without asking if it is needed and missing.
- `--json`: print the outcome as JSON instead.

**With `--json`**, the document holds `status`, `workspace` and `pipeline`, with
the pipeline's `name`.

## `liatir settings`

```text
liatir settings [--parallel-runs <number>] [--install-xvfb] [--json]
```

Shows the settings of the command line, or changes one. A setting is kept: it
holds for every later command, and the app shows the same value under
**Settings › Command line**.

```text
$ liatir settings --parallel-runs 4
Set parallel-runs to 4.
Settings:
  parallel-runs  4  How many commands run at once. AI Models always run one at a time.
```

::: info Coming in the next version
`liatir settings` arrives with the next release of Liatir.
:::

**Flags.**

- `--parallel-runs <number>`: how many commands may run at once, a whole number
  from 1 to 64. The default, 1, runs them one after another. Commands waiting
  now follow the new value. See
  [Several commands at once](./overview#several-commands-at-once).
- `--install-xvfb`: install Xvfb without asking if it is needed and missing.
- `--json`: print the settings as JSON instead.

**With `--json`**, the document holds `status` and `settings`, with
`parallelRuns`.

## `liatir status`

```text
liatir status [--json]
```

Shows the commands Liatir is running and those waiting, from any terminal of the
same Linux user. It answers at once and starts nothing.

```text
$ liatir status
Running in the workspace "My project":
  run "Nightly QC"  started 2 min ago, at FastQC
Waiting:
  run fastqc        arrived 12 s ago, waits for its turn
```

With nothing to show, it prints `No command is running.` It shows commands only:
what runs in the app is on its **Jobs** page.

::: info Coming in the next version
`liatir status` arrives with the next release of Liatir.
:::

**Flags.**

- `--json`: print the status as JSON instead.

**With `--json`**, the document holds `status`, `workspace` when commands are
running in one, and `commands`, empty when there are none. Each command has:

- `command`: what was typed, such as `run fastqc`, without its inputs;
- `state`: `running` or `waiting`;
- `since`: when it started or, if it waits, when it arrived;
- `step`: the step a run is at;
- `waitingFor`, when it waits: `turn` (its turn), `workspace` (the commands in
  another workspace), `environment` (the commands from another environment) or
  `ai-model` (another AI Model, for a run in progress).
