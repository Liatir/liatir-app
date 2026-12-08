# Run a pipeline on a server

Some analyses are too heavy for a laptop, or take all night. If your lab has a
more powerful computer, Liatir can run your pipeline **there** instead: you
prepare everything in the app as usual, press Run, and the other computer does
the work. You can turn yours off meanwhile. When the analysis is done, the
results are in your app.

That other computer is called a **server**: a computer you use from your own,
over the network, without sitting in front of it.

::: info Coming in the next version
Running pipelines on a server arrives with the next release of Liatir.
:::

## What you need

- **A server with Linux** that you can enter with a user name and a password.
  In a lab, ask the person who looks after it for three things: its **address**
  (such as `server.example.org`), your **user name** and your **password**.
- **Liatir installed on the server**, the same version as yours. The same
  person can do it, as
  [Install Liatir](../getting-started/install#with-your-package-manager)
  describes.

## Add the server, once

1. In Liatir, open **Settings** and find **Servers**.
2. Fill in a **name** of your choice, such as "Lab server", the **address** and
   your **user name** there.
3. Press **Add server**. If Liatir asks for your password, type it. Liatir uses it
   once, so that the server recognizes it from then on, and does not keep it.

## Run a pipeline there

1. Open your pipeline. Beside **Run pipeline** there is now a list that says
   **This computer**: choose your server.
2. Press **Run pipeline**. Liatir copies the files the pipeline needs to the
   server and starts it. A bar at the bottom of the page says what is happening.
3. Once the bar says that it **started**, you can close Liatir or turn your
   computer off.
4. Open Liatir when you like. If the analysis is done, Liatir brings its files
   to your computer and you find it in **Results**, as always. If it is not, the
   bar shows how it is going.

To end it early, press **Stop** on the bar.

## If it does not work

| Liatir says | What to do |
| --- | --- |
| Liatir is not installed on the server | [Install it](../getting-started/install#with-your-package-manager) there. |
| Liatir on the server is too old | Update Liatir on the server. |
| The server does not have the Plugin, or the AI Model | Install it on the server, with [`liatir plugins import`](../command-line/commands) or [`liatir models install`](../command-line/commands). A Plugin must have the same version as yours. |
| A step can only run on this computer | The pipeline has an API Connector request, a Python Script or an External Workflow. Those run only on your own computer for now. |
| Lost the connection | Nothing is lost: the server goes on, and Liatir keeps trying until the server answers again. |

## In more detail

**The connection.** Liatir connects with SSH, the usual way to enter a Linux
server, through the `ssh` program your computer already has. The server needs
nothing but SSH and Liatir. If the server does not use the usual port, 22, write
the port after the address: `server.example.org:2222`.

**Signing in.** Liatir makes a key of its own and adds it to the
`~/.ssh/authorized_keys` file of your account on the server, on the line that
ends in `Liatir`. Delete that line to keep Liatir out again. If your own SSH key
already opens the server, Liatir uses it and adds nothing.

**On the server.** The pipeline runs like a [`liatir` command](../command-line/overview),
in a workspace called "Runs from the app". If others are running there, it waits
its turn.

**Files.** A file is copied once, even when several pipelines use it. The copies
stay on the server, in `~/.local/share/app.liatir.app/remote`.
