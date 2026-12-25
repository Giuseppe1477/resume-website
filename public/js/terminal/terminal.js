import { commands, visible } from "./commands.js";
import { home, hostname, short, filesystem, paths } from "./filesystem.js";
import { toggle } from "./monitor.js";

const screen = document.querySelector(".screen");
const terminal = document.querySelector("#terminal");
const output = terminal.querySelector("#output");
const input = terminal.querySelector("#command");
const prompt = terminal.querySelector("#prompt");
const welcome = output.querySelector(".welcome");
const application = screen.querySelector("#application");
const back = application.querySelector("button");
const appInput = application.querySelector("input");
const appOutput = application.querySelector(".app-output");
const apps = new Map([
  ["matrix", () => import("./apps/matrix.js")],
  ["vim", () => import("./apps/vim.js")],
  ["zork", () => import("./apps/game.js")],
]);

let interrupt, controller;
const shell = {
  cwd: home,
  start: performance.now(),
  line,
  launch,
  open(url, title) {
    line("Opening " + title + " in a new tab…", "muted");
    line(url);
    window.open(url, "_blank", "noopener,noreferrer");
  },
  clear() {
    output.replaceChildren();
  },
  exit() {
    toggle(false);
    reset();
    document.activeElement.blur();
  },
  reboot() {
    reset();
    shell.start = performance.now();
    shell.clear();
    line("Giuseppe Linux 1.0 · booting…", "bright");
    const skip = document.createElement("button");
    skip.textContent = "Skip boot";
    skip.className = "skip";
    skip.onclick = () => interrupt?.();
    line().append(skip);
    const steps = [
      "[ OK ] Mounted portfolio",
      "[ OK ] Started coffee service",
      "[ OK ] Ready",
    ];
    sequence(steps, 460, reset);
  },
  ping() {
    line("PING localhost (127.0.0.1) · simulated");
    const steps = [1, 2, 3, 4].map(
      (i) =>
        "64 bytes from localhost: icmp_seq=" +
        i +
        " ttl=64 time=0.0" +
        (i + 1) +
        " ms",
    );
    sequence(steps, 750, (n) =>
      line(
        "--- localhost ping statistics ---\n" +
          n +
          " transmitted, " +
          n +
          " received, 0% packet loss",
      ),
    );
  },
};

function reset() {
  shell.cwd = home;
  setCommand("");
  output.replaceChildren(welcome);
  updatePrompt();
}
function updatePrompt() {
  prompt.textContent = `guest@${hostname}:${short(shell.cwd)}$`;
}
function bottom() {
  terminal.scrollTop = terminal.scrollHeight;
}
function sequence(steps, ms, done) {
  let i = 0;
  function finish() {
    clearInterval(timer);
    interrupt = null;
    input.readOnly = false;
    done(i);
    bottom();
  }
  input.readOnly = true;
  interrupt = finish;
  const timer = setInterval(() => {
    if (i === steps.length) return finish();
    line(steps[i++]);
    bottom();
  }, ms);
}

function line(text = "", type = "") {
  const row = document.createElement("div");
  row.className = type;
  row.textContent = text || "";
  output.append(row);
  return row;
}
function trimOutput() {
  let size = 0,
    rows = 0,
    controls = 0;
  for (const row of [...output.children].reverse()) {
    size += row.textContent.length;
    controls += row.childElementCount;
    if (++rows > 240 || size > 64000 || controls > 800) row.remove();
  }
}

// Split on unquoted whitespace only. No substitutions, escapes or shell syntax.
function parse(raw) {
  const args = [];
  let quote = "",
    word = "",
    started = false;
  for (const c of raw) {
    if (quote) {
      if (c === quote) quote = "";
      else word += c;
    } else if (c === '"' || c === "'") {
      quote = c;
      started = true;
    } else if (/\s/.test(c)) {
      if (started) args.push(word);
      word = "";
      started = false;
    } else {
      word += c;
      started = true;
    }
  }
  if (quote) throw Error("bash: unmatched quote");
  if (started) args.push(word);
  return args;
}

// The mirrored text gives the native editor enough space to wrap with the prompt.
function syncCommand() {
  input.parentElement.dataset.draft = input.value;
  delete input.dataset.candidates;
}
function setCommand(value) {
  input.value = value;
  syncCommand();
  input.setSelectionRange(value.length, value.length);
}

function execute(value) {
  if (interrupt || controller || !value.trim()) return;
  const raw = value.slice(0, input.maxLength).trim();
  const row = line("", "echo");
  const prefix = document.createElement("span");
  prefix.className = "prompt";
  prefix.textContent = prompt.textContent + " ";
  row.append(prefix, raw);
  setCommand("");
  try {
    const [name, ...args] = parse(raw);
    if (name.includes("/")) filesystem(shell, "run", [name]);
    else if (commands.has(name)) commands.get(name).run(shell, args);
    else throw Error("bash: " + name + ": command not found. Try help.");
  } catch (error) {
    line(error.message, "error");
  }
  updatePrompt();
  trimOutput();
  if (terminal.hidden) return;
  bottom();
  // Start long responses at the submitted command. Typing returns to the prompt.
  if (row.isConnected) {
    const delta =
      row.getBoundingClientRect().top - terminal.getBoundingClientRect().top;
    if (delta < 0) terminal.scrollTop += delta - 4;
  }
}

function complete() {
  if (!input.value || input.selectionStart !== input.value.length) return false;
  const match = input.value.match(/[^\s"']*$/);
  const word = match[0],
    before = input.value.slice(0, match.index);
  const options =
    !before && !word.includes("/") && !word.startsWith("~")
      ? visible()
          .map((c) => c.name)
          .filter((n) => n.startsWith(word))
      : paths(shell.cwd, word, /^\s*cd\s/.test(before));
  if (!options.length) return false;
  let prefix = options[0];
  while (!options.every((n) => n.startsWith(prefix)))
    prefix = prefix.slice(0, -1);
  if (options.length === 1 && !prefix.endsWith("/")) prefix += " ";
  if (word === prefix) {
    if (input.dataset.candidates === input.value) return false;
    input.dataset.candidates = input.value;
    line(options.join("  "), "muted");
    trimOutput();
  } else {
    const completion = before + prefix;
    if (completion.length <= input.maxLength) setCommand(completion);
    else line("Completion exceeds the input limit.", "error");
  }
  bottom();
  return true;
}

async function launch(name) {
  const load = apps.get(name);
  if (!load) throw Error("Executable unavailable");
  controller = new AbortController();
  const { signal } = controller;
  application.hidden = false;
  terminal.hidden = true;
  application.querySelector(".app-bar span").textContent = name;
  appOutput.textContent = "Loading…";
  appInput.value = "";
  const appLine = appInput.closest(".command-line");
  appLine.hidden = true;
  back.focus({ preventScroll: true });
  try {
    const app = await load();
    if (signal.aborted) return;
    appOutput.replaceChildren();
    await app.start({
      signal,
      finish(message) {
        if (!signal.aborted) finish(message);
      },
      status: application.querySelector(".app-bar span"),
      output: appOutput,
      read(submit) {
        appLine.hidden = false;
        if (screen.contains(document.activeElement))
          appInput.focus({ preventScroll: true });
        appInput.addEventListener(
          "keydown",
          (event) => {
            if (event.key !== "Enter" || event.isComposing) return;
            event.preventDefault();
            const value = appInput.value;
            appInput.value = "";
            submit(value);
          },
          { signal },
        );
      },
    });
  } catch {
    if (!signal.aborted) finish(name + ": could not load this application.");
  }
}
function finish(message) {
  if (!controller) return;
  const focused = screen.contains(document.activeElement);
  controller.abort();
  controller = null;
  appOutput.replaceChildren();
  application.hidden = true;
  terminal.hidden = false;
  if (message) line(message, "muted");
  if (focused) input.focus({ preventScroll: true });
  bottom();
}
back.addEventListener("click", () => finish());
screen.addEventListener("keydown", (event) => {
  if (event.isComposing || event.defaultPrevented) return;
  const cancel =
    event.ctrlKey &&
    event.key.toLowerCase() === "c" &&
    getSelection().isCollapsed &&
    (!event.target.matches("input, textarea") ||
      event.target.selectionStart === event.target.selectionEnd);
  if (controller && (event.key === "Escape" || cancel)) {
    event.preventDefault();
    finish();
  } else if (
    interrupt &&
    (cancel ||
      event.key === "Escape" ||
      (output.querySelector(".skip") && !event.ctrlKey && event.key !== "Tab"))
  ) {
    event.preventDefault();
    interrupt();
  }
});
input.addEventListener("keydown", (event) => {
  if (
    event.isComposing ||
    event.defaultPrevented ||
    interrupt ||
    event.altKey ||
    event.metaKey ||
    (event.shiftKey && event.key !== "Enter")
  )
    return;
  if (event.ctrlKey) {
    if (event.key !== "l") return;
    shell.clear();
  } else if (event.key === "Enter") execute(input.value);
  else if (event.key === "Tab") {
    if (!complete()) return;
  } else return;
  event.preventDefault();
});
input.addEventListener("input", () => {
  // A pasted block stays one editable command until Enter is pressed.
  if (input.value.includes("\n")) {
    const cursor = input.selectionStart;
    input.value = input.value.replace(/\n/g, " ");
    input.setSelectionRange(cursor, cursor);
  }
  syncCommand();
  bottom();
});
screen.addEventListener("click", (event) => {
  if (
    !getSelection().isCollapsed ||
    event.target.closest("button,input,textarea")
  )
    return;
  const field = controller
    ? appInput.closest("[hidden]")
      ? back
      : appInput
    : input;
  field.focus({ preventScroll: true });
  if (field === input) bottom();
});
input.disabled = false;
