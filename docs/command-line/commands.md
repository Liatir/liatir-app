# Commands

Every command the `liatir` command line understands. They run on Linux only; see
[Terminal and servers](./overview) for how they work, the display they need, and their
exit statuses.

`liatir --help` prints this list in short.

Names are matched without regard to case. A name with spaces goes in quotes:
`liatir run "Nightly QC"`.

## `liatir run`

```text
liatir run <name> [--workspace <name>] [--input <name>=<value>]... [--install-xvfb]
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

It exits with status 0 when the run is done, 1 when it fails, and 2 when the
command line is wrong.

## `liatir help`

```text
liatir help <name> [--workspace <name>] [--install-xvfb]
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

`liatir help` with no name, like `liatir --help`, lists the commands.

## `liatir list`

```text
liatir list [--workspace <name>] [--install-xvfb]
```

Lists everything `liatir run` can run in the workspace, grouped as Tools, AI
Tools, Plugins, Scripts, External Workflows and Pipelines, with the name to type
first. It ends with the AI Models, marking those that are installed.

**Flags.**

- `--workspace <name>`: the workspace to list, created if it does not exist.
  Without it, the workspace opened last.
- `--install-xvfb`: install Xvfb without asking if it is needed and missing.

## `liatir models install`

```text
liatir models install <name> [--install-xvfb]
```

Downloads and installs an AI Model, by the id or the name `liatir list` shows,
such as `liatir models install bowang-scgpt-whole-human`. It prints the
download's progress every 10%, then `Installed <model>.` This is the only
command that needs the internet; once installed, a model runs offline. An AI
Model is shared by every workspace.

**Flags.**

- `--install-xvfb`: install Xvfb without asking if it is needed and missing.

## `liatir plugins import`

```text
liatir plugins import <file.lia> [--install-xvfb]
```

Imports a Plugin from its `.lia` file, as opening the file in the app does.
Plugins are shared by every workspace. Afterwards `liatir list` shows it, and
`liatir run` runs it by its name.

**Flags.**

- `--install-xvfb`: install Xvfb without asking if it is needed and missing.

## `liatir pipelines import`

```text
liatir pipelines import <file> [--workspace <name>] [--install-xvfb]
```

Imports a pipeline from a file exported with **Export** on the Pipelines page of
the app, so a pipeline built on one computer runs on another. Afterwards
`liatir run` runs it by its name.

**Flags.**

- `--workspace <name>`: the workspace to import into, created if it does not
  exist. Without it, the workspace opened last.
- `--install-xvfb`: install Xvfb without asking if it is needed and missing.
