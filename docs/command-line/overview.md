# Terminal and servers

Usually you use Liatir by clicking in its window. You can also use it by
**typing commands** in a **terminal**: a window that shows only text, where you
write an instruction, press Enter, and the computer carries it out. Using a
program this way is called the **command line**.

Whatever you run this way is saved exactly as if you had clicked it in the app:
open Liatir later and you find the files and the results there.

It works on **Linux** only. On Windows and Mac, use the app.

## When it is useful

Whenever nobody sits in front of Liatir's window:

- **On a server.** A server is a powerful computer, such as your lab's, that has
  no screen of its own. You connect to it from your own computer over the
  network, usually with the `ssh` command, and type commands there. The analysis
  then runs on the server's processors and memory instead of your laptop's.
  If you prefer clicking to typing, the app can do this for you: see
  [Run a pipeline on a server](../pipeline/servers).
- **On a schedule.** A command can start by itself at a set time, for example
  every night at 2, to check the data sequenced that day.
- **In automatic checks.** Developers can make sure a pipeline still works every
  time they change it.

## Try it in three steps

1. **Install Liatir** on the Linux computer, as
   [Install Liatir](../getting-started/install#with-your-package-manager)
   describes. On Ubuntu, for example, it ends with `sudo apt install liatir`.
2. **See what you can run:**

   ```sh
   liatir list --workspace "My project"
   ```

   A **workspace** is where Liatir keeps one project's files and results, the
   same as in the app; `--workspace "My project"` uses the one called
   "My project", and creates it the first time. The command prints every tool,
   AI Tool, Plugin and pipeline you can run, each with the name to type.

   On a server, the first time, Liatir may ask to install **Xvfb**, a screen
   that exists only in the computer's memory and that Liatir needs even without a
   window. Press Enter to say yes, and type your password if the computer asks
   for it.
3. **Run one.** This checks the quality of a file of sequencing reads called
   `sample.fastq`, with the tool FastQC:

   ```sh
   liatir run fastqc --input input=sample.fastq
   ```

   Word by word:

   - `liatir`: the program.
   - `run`: what to do, here run something.
   - `fastqc`: what to run, a name `liatir list` printed.
   - `--input input=sample.fastq`: what to give it, the file `sample.fastq` as
     FastQC's input called `input`. `liatir help fastqc` shows the inputs a tool
     takes and their names.

   It prints each step while it works, and at the end where to find the result.
   It uses the workspace of the step before, "My project".

The rest of this page explains how it all works, in more detail.

## What it does

`liatir run` runs any tool by name — a Native Tool such as FastQC, an AI Tool,
a Plugin, a Python Script, an External Workflow — or a pipeline you saved in
the app. A single tool runs on its own: you do not build a pipeline for it.

The run is the same one the app makes. The command hands the work to Liatir
running with its window hidden, which uses the same engine and records the run
the same way: your input files are added to the workspace's **Data**, and the
outcome becomes a **Result** you can open later in the app. While it runs, the
command prints each step as it starts and ends; when it finishes, it prints the
output files and exits with a [status](#exit-status) a script can check.

Every command is described in [Commands](./commands).

## Install

The command comes with Liatir: install it as
[Install Liatir Beta](../getting-started/install#linux) describes.

- With the `.deb` or `.rpm` package, the command is `liatir`.
- With the AppImage, run the AppImage file itself with the same words:

  ```sh
  ./Liatir_*.AppImage run fastqc --input input=sample.fastq
  ```

On a server, install Liatir
[with the package manager](../getting-started/install#with-your-package-manager):
`apt install liatir`, `dnf install liatir` or `zypper install liatir`. The
package brings the libraries Liatir needs with it, while the AppImage takes some
of them from the computer: on a minimal server it stops with
`libEGL.so.1: cannot open shared object file`.

## A display, and Xvfb

Liatir runs its engine inside its own window, even when that window is hidden,
and a window needs a display. On a Linux desktop the display is already there
and Liatir uses it.

A server usually has none. Then Liatir starts **Xvfb**, a virtual display that
exists only in memory, uses it for the runs, and stops it when the last command
ends. Nothing is shown anywhere.

If Xvfb is not installed, Liatir offers to install it:

```text
Liatir needs a display, and this machine has none. It can use Xvfb, a virtual display, but Xvfb is not installed.
Install Xvfb? [Y/n]
```

Press Enter to install it with the system's package manager (`apt-get`, `dnf`,
`yum`, `zypper` or `pacman`), through `sudo` unless you are root. This happens
once.

A script cannot answer that question, so when nobody is at the terminal Liatir
does not ask: it stops with status 3 and says how to install Xvfb. Add
`--install-xvfb` to any command to install it without asking. In a script,
`sudo` must work without a password, or the command must run as root.

## Several commands at once

You can start a command while another one is still running, from a second
terminal or from a script. It does not fail: it waits for its turn, says so, and
then runs.

```text
$ liatir run fastqc --input input=sample2.fastq
Waiting for its turn: 1 command ahead of it.
Running FastQC in the workspace "My project".
```

To see what is running and what is waiting, ask from any terminal:

```text
$ liatir status
Running in the workspace "My project":
  run "Nightly QC"  started 2 min ago, at FastQC
Waiting:
  run fastqc        arrived 12 s ago, waits for its turn
```

By default Liatir runs **one command at a time**. That is the safest choice:
each analysis has the whole computer to itself, and two heavy ones cannot use up
its memory together. On a big computer, such as a lab server, you can let
several run at once, here 4:

```sh
liatir settings --parallel-runs 4
```

The same setting is in the app, under **Settings › Command line**. It is kept,
so you set it once. The steps inside one pipeline still run one after another.

Whatever the setting, a few rules keep the runs safe:

- **AI Models run one at a time.** Two AI Models on the same graphics card
  usually stop with an out-of-memory error, so each waits for the one before it
  to finish, and its command says so.
- **One workspace at a time.** A command for another workspace waits until the
  commands running finish.
- **`liatir list`, `liatir help`, `liatir settings` and `liatir status` never wait
  for a turn**: they only look, or change a setting.
- **Ctrl+C stops only your command.** Its run stops, its Result records it as
  cancelled, and the other commands go on.

::: info Coming in the next version
Running several commands at once arrives with the next release of Liatir. In
Liatir 1.1.0, a command started while another one runs stops with status 3.
:::

### How it works

The first command starts Liatir in the background, with its window hidden. Every
command, the first included, hands its work to that background Liatir and
prints what it reports. The background Liatir ends by itself when no command is
left. It is the only Liatir that changes your workspace files, so runs never
overwrite each other's Results.

Two consequences:

- **The app and the commands do not run together** for the same Linux user,
  because both would change the same files. A command started while the app is
  open stops with status 3; the app opened while commands run says so, and
  closes.
- **A command typed with another environment waits.** A run uses the
  environment it starts in, such as the `PATH` where tools are found. A command
  whose environment differs from the background Liatir's, for example in a
  terminal with another conda environment active, waits until the commands
  running finish, then gets a background Liatir of its own. Variables that only
  describe the terminal, such as `PWD` or `SSH_TTY`, do not count.

What the background Liatir and the tools write outside a command's own output
is kept in `~/.local/share/app.liatir.app/command-host.log`, replaced each time
a background Liatir starts.

## Workspaces

Commands use the same workspaces as the app, for the same Linux user.
`--workspace <name>` picks one by name and creates it if it does not exist.
Without it, a command uses the workspace opened last, in the app or by an
earlier command.

## Exit status

Every command ends with one of these statuses:

| Status | Meaning |
| --- | --- |
| `0` | Done. |
| `1` | It ran and failed: a step ended in error, for example. The message says why. |
| `2` | The command line is wrong: an unknown name or flag, a missing or malformed input, a file that does not exist. Nothing ran. |
| `3` | Liatir cannot run on this machine now: the Liatir app is open, there is no display and Xvfb cannot be used, or this is not Linux. Nothing ran. |

Messages go to standard error; progress and outputs go to standard output.

If you stop a command with Ctrl+C, its run stops with it and its Result records
it as cancelled. If Liatir itself is stopped, the next time it starts, as the
app or for a command, it records the runs it had in progress as interrupted.

## JSON output

The commands print sentences meant for a person. A **script**, a program that
runs commands for you, reads sentences badly: if a word changes, it breaks. Add
`--json` to any command and it prints its outcome as **JSON** instead: a
standard way of writing data as text, which every programming language reads.

::: info Coming in the next version
`--json` arrives with the next release of Liatir. Liatir 1.1.0 does not accept
it yet.
:::

```sh
liatir run fastqc --input input=sample.fastq --json
```

```json
{
  "status": 0,
  "workspace": "My project",
  "run": {
    "id": "ac10df52-d0c1-4709-9818-1bcc06cc601c",
    "name": "FastQC",
    "status": "done",
    "steps": [
      {
        "name": "FastQC",
        "status": "done",
        "durationMs": 78
      }
    ],
    "outputs": []
  }
}
```

The rules are the same for every command:

- Standard output holds that document and nothing else. Progress is not
  printed, so the document can go straight to another program.
- It is printed whatever happens, also when the command fails or cannot start.
- `status` is the command's [exit status](#exit-status). When it is not `0`,
  `error` says why, with the message standard error also shows:

  ```json
  {
    "status": 2,
    "error": "Nothing is named \"nope\". `liatir list` shows the names."
  }
  ```

[Commands](./commands) lists what each command's document contains. For
example, `jq`, a small program that picks values out of JSON, prints the id of
the run:

```sh
liatir run fastqc --input input=sample.fastq --json | jq -r .run.id
```

## Examples

### On a server

```sh
ssh lab-server
liatir models install bowang-scgpt-whole-human --install-xvfb
liatir list --workspace "Project A"
liatir help ai-single-cell-embedding --workspace "Project A"
liatir run ai-single-cell-embedding --workspace "Project A" \
  --input modelId=bowang-scgpt-whole-human --input inputFile=data/pbmc.h5ad
```

### Every night, with cron

```text
0 2 * * * cd /srv/sequencing && liatir run "Nightly QC" --workspace QC --input reads=latest.fastq.gz >> /var/log/liatir-qc.log 2>&1
```

`Nightly QC` is a pipeline saved in the app, or imported with
[`liatir pipelines import`](./commands#liatir-pipelines-import), and `reads` is
the name `liatir help "Nightly QC"` gives its input.

### In continuous integration

```yaml
- name: Check the pipeline still runs
  run: |
    liatir pipelines import pipelines/qc.json --workspace ci --install-xvfb
    liatir run QC --workspace ci --input reads=tests/data/small.fastq
```

The step fails when `liatir run` exits with any status other than 0.
