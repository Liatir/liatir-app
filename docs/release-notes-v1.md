# Liatir 1 release notes

## 1.2.1

Only for Windows, from the Microsoft Store, which did not publish 1.2.0: this
version brings everything in 1.2.0 below to Windows. Windows now shows the other
programs Liatir works with, such as WSL2 and SSH, only Liatir's own two folders,
and keeps the rest of the data apps keep in your user folder private, as the
Microsoft Store asks.

## 1.2.0

### Run a pipeline on a server

If your lab has a more powerful computer, Liatir can now run a pipeline there.
Choose the server beside **Run pipeline** and press Run: the work goes on there,
even with your own computer turned off, and when it is done the Result is in
your workspace like any other. The server can be your lab's own, inside its
network. Liatir connects to it directly with SSH, the standard way to sign in to
a server, and through no service of ours. See
[Run a pipeline on a server](./pipeline/servers).

### Several terminal commands at once

A `liatir` command started while another one runs now waits for its turn,
instead of stopping with status 3. You choose how many run at the same time in
**Settings › Command line**, or with `liatir settings --parallel-runs`.
`liatir status` shows what is running and what waits, and `--json` makes any
command print its outcome as JSON, for a script to read. See
[Terminal and servers](./command-line/overview).

### AI Models one at a time

Two AI Models on the same graphics card usually stop with an out-of-memory
error, so Liatir now runs one at a time, in the app and in the terminal. A
second one waits and starts by itself; **Jobs** lists it as waiting, and you can
stop it there.

### Fixes

- **Windows.** Liatir from the Microsoft Store could not start its
  bioinformatics tools, and FastQC and some Plugins failed: Windows kept the
  files Liatir writes out of reach of the other programs it works with. Every
  version is now tested as the Microsoft Store installs it.
- **Plugins.** A Plugin that gives its file the same name at every run no longer
  replaces the file of an earlier run, whose Result then showed the later run's
  data. Plugins also start with a Node older than version 22, such as the one
  Ubuntu installs.
- **Linux.** The app no longer closes at random on X11, the display system many
  Linux computers still use. On a server, `liatir` commands start at once
  instead of half a minute late.
- **Terminal.** If the background Liatir stops unexpectedly, the tool it was
  running stops too, instead of going on alone.
- **Pages written by an AI Model.** Such a page runs apart from the app, but on
  Windows it could still reach Liatir's commands. It no longer can.

## 1.1.0

### Liatir from a Linux terminal

`liatir run` runs a Native Tool, AI Tool, Plugin, Script, External Workflow or
saved pipeline by name, with no window, through the same engine as the app. Its
input files and its Result are saved in the workspace like any other run, so
you can open them later in the app. `liatir list`, `liatir help`,
`liatir models install`, `liatir plugins import` and
`liatir pipelines import` cover the setup a server cannot click through. On a
machine with no display, Liatir starts Xvfb, a virtual display that exists only
in memory, and offers to install it when it is missing. Every command ends with
a status a script can check. See [Terminal and servers](./command-line/overview).

### Install on a server with apt, dnf or zypper

Liatir has its own signed package archive. A Debian or Ubuntu server, a Fedora
server or an openSUSE server adds it once, then installs Liatir with
`apt install liatir`, `dnf install liatir` or `zypper install liatir`, and
receives new versions with its ordinary system updates. Installations from the
`.deb` or `.rpm` file receive updates the same way once the archive is added.
See [Install Liatir](./getting-started/install#linux).

### Open a Plugin with a double click

Opening a `.lia` file from the file manager now imports it into Liatir, as
**Import** on the Plugins page does. Before, it did nothing.

## 1.0.0

### Plugins shared across workspaces

A `.lia` Plugin imported once is available in every workspace. Plugins imported
in earlier versions are collected automatically, and saved pipelines keep
working. Runs, Jobs, logs and Results still belong to the workspace where they
started, even if you switch workspace while they run.

Leaving a workspace no longer stops tools, Plugins or Scripts that are running:
they finish and save their Results where they started. Pipelines still stop when
you leave their workspace, so Liatir now asks before switching.

### Python Scripts

**Scripts** in the sidebar holds small Python programs for the current
workspace. Each script declares its inputs and outputs; Liatir checks them on
every run, so a pipeline only passes on values of the declared kind. Scripts run
on their own or as pipeline steps, and every run keeps a copy of the exact code
and packages it used. **Copy to workspace** makes an independent copy for
another project. Earlier JavaScript scripts stay readable and exportable under
**Older JavaScript scripts**; they are not converted.

### Seven new pipeline presets

Docking with a 3D view of the complex, screening with GNINA rescoring, docking
to molecular dynamics and analysis, trajectory motion and interactions,
metabolic fluxes and feasible ranges, biochemical reaction networks, and
multicellular populations. Each card says what it produces, what you choose and
what it requires (platform, components, NVIDIA GPU) before you start. Scientific
settings are left to you; a preset is not a validated study.

### Quenta

- **Two local model profiles.** Standard for 16 GB of memory (Qwen 3.5 9B, a
  6.6 GB download) and Extended for 32 GB (Qwen 3.8 27B, 17.7 GB). Nothing is
  downloaded until you choose a profile; a model you already use is kept, and
  you can switch profile or pick another installed model in Quenta's settings.
- **No unnecessary engine downloads.** When Quenta is set to an Ollama address
  other than the standard one and it does not answer, Liatir now reports it
  instead of downloading and starting its own engine there.
- **Stage.** A chat beside a live Stage: ask for an interactive page about the
  Results you attach or about any topic, watch each step as Quenta works, and ask
  for changes in the next message to get a new version. The page is built from more
  than forty ready-made elements (charts, tables, diagrams, quizzes, sliders, tabs,
  pop-ups and more), and numbers about your Results are read from their saved
  tables, with the source shown under each one. The page runs without internet,
  external resources or access to your files and app commands, is saved as a new
  Result with its sources, and can be downloaded as one HTML file.

#### Why the Standard profile uses Qwen 3.5 9B

Gemma 4 12B was compared with Qwen 3.5 9B on a 16 GB Mac, with four
Quenta-style questions (a docking result in Italian, a failed job, a question
whose answer was not in the data, a greeting):

| | Qwen 3.5 9B (Standard) | Gemma 4 12B |
| --- | --- | --- |
| Memory while loaded | about 6.2 GB | about 9.6 GB |
| Writing speed | about 9 tokens/s | about 5 tokens/s |
| Answered in the user's language | yes | yes |
| Said when data was missing | yes | yes |
| Unsupported suggestions | a "Repair" setting Liatir does not have; file formats absent from the log | two analysis tools Liatir does not include |

The answers were of similar quality, so the lighter and faster model stays the
Standard profile and leaves more memory to scientific tools. Bonsai 2 27B, a
compressed version of Qwen 3.8 27B, was also tried: its answers were slightly
more careful, but it wrote about 4 tokens per second (Qwen 3.5 9B about 10, on
the same Ollama version) and it needs a newer Ollama than earlier Liatir
installations have. Four questions are
not a benchmark. The Extended profile was not measured: its model does not fit
in 16 GB of memory.

### Not yet done

An extended run of long scientific workflows was not part of this release
check. Publication is a separate step.
