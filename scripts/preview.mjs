import { fork } from "node:child_process";
import { createHash } from "node:crypto";
import { once } from "node:events";
import { closeSync, mkdirSync, openSync, rmSync } from "node:fs";
import { connect, createServer } from "node:net";

// Only the preview for this checkout listens here. Never kill a process by port.
const windows = process.platform === "win32";
const port = 8787;
const id = createHash("sha256")
  .update(import.meta.dirname)
  .digest("hex");
const pipe = windows
  ? String.raw`\\.\pipe\resume-${id}`
  : ".wrangler/preview.sock";

async function request(command) {
  const socket = connect(pipe);
  try {
    await once(socket, "connect");
    socket.write(command);
    let reply = "";
    for await (const chunk of socket) reply += chunk;
    if (!reply) throw new Error("Lost contact with the preview.");
    return reply;
  } catch (error) {
    if (["ENOENT", "ECONNREFUSED"].includes(error.code)) return null;
    throw error;
  }
}

async function serve() {
  const { unstable_dev } = await import("wrangler");
  const worker = await unstable_dev(undefined, {
    config: "wrangler.jsonc",
    port,
    experimental: { watch: true },
  });
  const url = `http://${worker.address}:${worker.port}`;
  const server = createServer((socket) => {
    socket.on("error", () => socket.destroy());
    socket.once("data", async (command) => {
      if (command.toString() !== "stop") {
        return socket.end(`Preview already running at ${url}`);
      }
      server.close();
      await worker.stop();
      socket.end("Preview stopped.");
    });
  });
  server.listen(pipe);
  await once(server, "listening");
  process.send(`Preview running at ${url} (npm stop to shut down)`);
  process.disconnect();
}

async function start() {
  const running = await request("status");
  if (running) return console.log(running);

  // Wrangler can wait indefinitely when another server owns the port.
  const probe = createServer().listen(port, "127.0.0.1");
  try {
    await once(probe, "listening");
    probe.close();
  } catch (error) {
    if (error.code !== "EADDRINUSE") throw error;
    console.error(
      `Port ${port} is in use. Stop the other server and try again.`,
    );
    process.exitCode = 1;
    return;
  }

  mkdirSync(".wrangler", { recursive: true });
  if (!windows) rmSync(pipe, { force: true }); // Socket left after a crash
  const log = openSync(".wrangler/preview.log", "w");
  const child = fork(import.meta.filename, ["serve"], {
    detached: true,
    stdio: ["ignore", log, log, "ipc"],
    windowsHide: true,
  });
  closeSync(log);
  const timeout = setTimeout(() => child.kill(), 30000);
  child.once("exit", () => {
    clearTimeout(timeout);
    console.error(
      "Preview failed to start. See .wrangler/preview.log for details.",
    );
    process.exitCode = 1;
  });
  child.once("message", (message) => {
    clearTimeout(timeout);
    console.log(message);
    child.unref();
  });
}

switch (process.argv[2]) {
  case "start":
    await start();
    break;
  case "stop":
    console.log((await request("stop")) ?? "Preview is already stopped.");
    break;
  case "serve":
    await serve();
    break;
}
