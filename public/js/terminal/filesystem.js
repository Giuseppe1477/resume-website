import { documents, projects, resources } from "./portfolio.js";

export const hostname = "local";
export const home = "/home/guest";
export const short = (path) => path.replace(/^\/home\/guest(?=\/|$)/, "~");
const root = {
  home: {
    guest: {
      Desktop: {
        "resume.pdf": { href: resources.resume, type: "PDF document" },
        "github.url": { href: resources.github, type: "Internet shortcut" },
      },
      Documents: Object.fromEntries(
        Object.entries(documents).map(([key, text]) => [key + ".txt", text]),
      ),
      Projects: Object.fromEntries(
        projects.map((project) => [
          project.folder,
          { "README.md": project.body },
        ]),
      ),
      Games: {
        zork: { app: "zork" },
        "README.txt":
          "Run ./zork here to start a locally supplied Z-machine story. Use Back to shell or Escape to leave.",
      },
      "README.txt":
        "Welcome! Type help to list commands.\nls lists this folder. Try cd Documents, then cat skills.txt.\ncd ~ takes you home. Try tree or ls -la.\nThis miniature filesystem is read-only.\nP.S. Some files hide from ls.",
      ".bashrc":
        "# Productivity settings\nalias deploy='coffee first'\n# TODO: teach the shell aliases.",
      ".secret": "Try sudo hire giuseppe. The password is good judgment.",
    },
  },
  etc: {
    hostname,
    "os-release": 'NAME="Giuseppe Linux"\nVERSION="1.0"\nID=giuseppe',
  },
  bin: {},
};

const directory = (node) => typeof node === "object" && !node.href && !node.app;
const join = (path, name) => (path === "/" ? "" : path) + "/" + name;
export function resolve(cwd, target) {
  const parts = [];
  const stack = [root];
  const path = target.replace(/^~(?=\/|$)/, home);
  if (!path) throw Error("No such file or directory");
  for (const part of (path.startsWith("/") ? path : join(cwd, path)).split(
    "/",
  )) {
    const node = stack.at(-1);
    if (!directory(node)) throw Error("Not a directory");
    if (!part || part === ".") continue;
    if (part === "..") {
      if (parts.length) {
        parts.pop();
        stack.pop();
      }
    } else {
      if (!Object.hasOwn(node, part)) throw Error("No such file or directory");
      parts.push(part);
      stack.push(node[part]);
    }
  }
  return { path: "/" + parts.join("/"), node: stack.at(-1) };
}

export function paths(cwd, word, onlyDirectories) {
  if (word === "~") return ["~/"];
  const base = word.slice(0, word.lastIndexOf("/") + 1);
  try {
    const { node } = resolve(cwd, base || ".");
    if (!directory(node)) return [];
    return Object.entries(node)
      .filter(
        ([name, child]) =>
          (!onlyDirectories || directory(child)) &&
          (!name.startsWith(".") || word.slice(base.length).startsWith(".")),
      )
      .map(([name, child]) => base + name + (directory(child) ? "/" : ""))
      .filter((path) => path.startsWith(word));
  } catch {
    return [];
  }
}

function listing(shell, path, node, flags, recursive, prefix = "") {
  const long = flags.includes("l");
  const row = recursive || long ? null : shell.line();
  const list = directory(node)
    ? Object.entries(node).filter(
        ([name]) => flags.includes("a") || !name.startsWith("."),
      )
    : [[path.split("/").at(-1), node]];
  if (directory(node) && flags.includes("a"))
    list.unshift([".", node], ["..", node]);
  for (const [index, [name, child]] of list.entries()) {
    const dir = directory(child);
    const target = directory(node) ? join(path, name) : path;
    const shown = dir ? name + "/" : child.app ? name + "*" : name;
    const type = dir ? "directory" : child.app ? "executable" : "regular";
    const output = row ?? shell.line();
    const last = index === list.length - 1;
    if (recursive) output.append(prefix + (last ? "└── " : "├── "));
    if (long)
      output.append(
        (dir ? "dr-xr-xr-x" : child.app ? "-r-xr-xr-x" : "-r--r--r--") +
          " guest ",
      );
    const entry = document.createElement("span");
    entry.className = type;
    entry.textContent = shown;
    if (row && index) output.append("  ");
    output.append(entry);
    if (recursive && dir)
      listing(
        shell,
        target,
        child,
        "",
        true,
        prefix + (last ? "    " : "│   "),
      );
  }
}

export function filesystem(shell, cmd, args) {
  let flags = "";
  args = [...args];
  if (cmd === "ls") {
    while (args[0]?.startsWith("-")) {
      const flag = args.shift();
      if (!/^-[al]+$/.test(flag)) throw Error("ls: unsupported option " + flag);
      flags += flag;
    }
  }
  if (!args.length && ["ls", "tree", "cd"].includes(cmd))
    args.push(cmd === "cd" ? "~" : ".");
  if (!args.length) throw Error(cmd + ": missing file operand");
  if (args.length > 1 && cmd !== "cat")
    throw Error(cmd + ": too many arguments");
  if (args.length > 8) throw Error("cat: limit of eight files");
  for (const target of args) {
    try {
      const { path, node } = resolve(shell.cwd, target);
      const dir = directory(node);
      if (cmd === "ls" || cmd === "tree") {
        if (cmd === "tree") shell.line(target);
        listing(shell, path, node, flags, cmd === "tree");
      } else if (cmd === "file") {
        shell.line(
          target +
            ": " +
            (dir
              ? "directory"
              : node.app
                ? "executable application"
                : node.type || "UTF-8 text"),
        );
      } else if (cmd === "cd" || (cmd === "open" && dir)) {
        if (!dir) throw Error("Not a directory");
        shell.cwd = path;
      } else if (cmd === "run" || (cmd === "open" && node.app)) {
        if (dir) throw Error("Is a directory");
        if (!node.app) throw Error("Permission denied");
        shell.launch(node.app);
      } else if (cmd === "open" && node.href) {
        shell.open(node.href, target);
      } else {
        if (dir) throw Error("Is a directory");
        if (typeof node !== "string") throw Error("Use open " + target);
        shell.line(node);
      }
    } catch (error) {
      throw Error(
        (cmd === "run" ? "bash" : cmd === "cd" ? "bash: cd" : cmd) +
          ": " +
          target +
          ": " +
          error.message,
      );
    }
  }
}
