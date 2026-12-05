# Terminal and servers

Liatir can also work without its window, from a **terminal**: the text window
where you type commands instead of clicking. This way of using it is called the
**command line**. It works on Linux only; on Windows and macOS, use the app.

It is for the times nobody sits in front of the app:

- **On a server.** A powerful computer, such as your lab's or your institute's,
  that has no screen and that you reach from your own computer over the network
  (usually with `ssh`). You type a command there, and the analysis runs on the
  server's processors and memory.
- **On a schedule.** A command that starts by itself at set times, for example
  every night at 2 to check the day's sequencing data.
- **In automatic tests.** A check that a pipeline still runs, every time its
  files change.

One command runs a tool or a saved pipeline. This one makes FastQC's quality
report for a sequencing file:

```sh
liatir run fastqc --input input=sample.fastq
```

Nothing is lost by not using the window: everything a command runs is saved in
your workspace, and you can open it later in the app.

## What it does

`liatir run` runs any tool by name — a Native Tool such as FastQC, an AI Tool,
a Plugin, a Python Script, an External Workflow — or a pipeline you saved in
the app. A single tool runs on its own: you do not build a pipeline for it.

The run is the same one the app makes. Liatir starts with its window hidden,
hands the work to the same engine, and records it the same way: your input
files are added to the workspace's **Data**, and the outcome becomes a
**Result** you can open later in the app. While it runs, the command prints each
step as it starts and ends; when it finishes, it prints the output files and
exits with a [status](#exit-status) a script can check.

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
exists only in memory, uses it for the run, and stops it at the end. Nothing is
shown anywhere.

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

## One Liatir at a time

A command and the open app would change the same workspace files, so they never
run together for the same Linux user:

- A command started while the app is open, or while another command runs,
  stops with status 3.
- The app opened while a command runs says so, and closes.

Run commands one after another, or in separate Linux user accounts.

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
| `3` | Liatir cannot run on this machine now: Liatir is already open, there is no display and Xvfb cannot be used, or this is not Linux. Nothing ran. |

Messages go to standard error; progress and outputs go to standard output.

If you stop a command with Ctrl+C, the run stops with it. The next time Liatir
starts, as the app or as a command, it records that run as interrupted.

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
