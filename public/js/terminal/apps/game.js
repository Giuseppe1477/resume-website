import { storage } from "../monitor.js";

// Filename in public/games/zork/. Set null to disable loading the story.
const storyFile = "zork1.z3";
const saveKey = "zork.quetzal";

function save(bytes) {
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return !!storage(saveKey, btoa(binary));
}
function restore() {
  try {
    const encoded = storage(saveKey);
    if (!encoded || encoded.length > 256000) return null;
    const binary = atob(encoded);
    if (!binary.startsWith("FORM") || binary.slice(8, 12) !== "IFZS")
      return null;
    return Uint8Array.from(binary, (c) => c.charCodeAt(0));
  } catch {
    return null;
  }
}

export async function start({ output, read, finish, signal, status }) {
  const missing =
    "zork: no story installed. A separately licensed .z3 file is required.";
  const invalid =
    "zork: unable to read this story. Check the version 3 Z-code file.";
  if (!storyFile) return finish(missing);
  if (!/^[\w-]+\.z3$/.test(storyFile)) return finish(invalid);
  const url = new URL("../../../games/zork/" + storyFile, import.meta.url);
  const response = await fetch(url, {
    signal,
    mode: "same-origin",
    redirect: "error",
  });
  if (!response.ok) return finish(missing);
  if (Number(response.headers.get("content-length")) > 131072)
    return finish(invalid);
  const bytes = new Uint8Array(await response.arrayBuffer());
  if (bytes[0] !== 3 || bytes.length < 64 || bytes.length > 131072)
    return finish(invalid);
  const { Machine } = await import("../../../vendor/zmachine/machine.js");
  if (signal.aborted) return;
  const vm = Machine.create(bytes, { seed: Date.now() });
  if (!(vm instanceof Machine)) return finish(invalid);

  function turn(value) {
    try {
      const row = document.createElement("div");
      output.append(row);
      if (value !== undefined) {
        row.append("> " + value + "\n");
        if (vm.resume({ line: value })) return finish(invalid);
      }
      // Bound computation even for a malformed story with no input instruction.
      for (let i = 0; i < 8; i++) {
        const stop = vm.run(25000);
        const text = vm.flushText().slice(0, 16000);
        // The input line already has a prompt.
        row.append(
          stop.kind === "input-line" ? text.replace(/\s*>\s*$/, "") : text,
        );
        vm.state.screen.lower.runs.length = 0;
        if (stop.kind === "budget") continue;
        if (stop.kind === "save") {
          const saved = save(stop.data);
          if (!saved) row.append("Local saves unavailable.\n");
          vm.resume({ saved });
        } else if (stop.kind === "restore") {
          const data = restore();
          const error = vm.resume({ restore: data });
          if (!data || error) row.append("No compatible save.\n");
        } else if (stop.kind === "input-line" || stop.kind === "quit") {
          while (output.childElementCount > 60) output.firstChild.remove();
          const stats = vm.state.screen.statusLine;
          if (stats?.score !== undefined)
            status.textContent = `${stats.score} pts · ${stats.moves} moves`;
          output.scrollTop = row.offsetTop;
          if (stop.kind === "quit") return finish("Story ended.");
          return;
        } else return finish(invalid);
      }
      finish(invalid);
    } catch {
      finish(invalid);
    }
  }
  read(turn);
  turn();
}
