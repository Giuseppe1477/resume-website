import { documents, projects, resources, jobs } from "./portfolio.js";
import { filesystem, hostname } from "./filesystem.js";
import { theme, toggle } from "./monitor.js";

export const commands = new Map();
function register(group, usage, description, run, aliases = []) {
  const name = usage.split(" ")[0];
  const command = { name, group, usage, description, run, aliases };
  for (const key of [name, ...aliases]) commands.set(key, command);
}
export const visible = () =>
  [...commands.values()].filter((c, i, all) => c.group && all.indexOf(c) === i);

for (const [key, description] of Object.entries({
  about: "Professional introduction.",
  contact: "Email, phone, profiles and résumé.",
}))
  register("Portfolio", key, description, (s) => s.line(documents[key]));
for (const [key, url] of Object.entries(resources)) {
  const label = {
    resume: "Résumé (PDF)",
    linkedin: "LinkedIn",
    github: "GitHub",
  }[key];
  register("Portfolio", key, "Open " + label + " in a new tab.", (s) =>
    s.open(url, label),
  );
}
function hire(s) {
  s.line(
    "Have an engineering role in mind? I'd love to hear about your team.",
    "bright",
  );
  s.line(documents.contact);
}
register("Portfolio", "hire", "Get in touch about opportunities.", hire);
register("Filesystem", "pwd", "Print the working directory.", (s) =>
  s.line(s.cwd),
);
for (const [usage, description] of [
  [
    "ls [-la] [path]",
    "List entries. -l includes modes, -a shows hidden files.",
  ],
  ["cd [path]", "Change directory. Try cd .. or cd ~."],
  ["cat <file> ...", "Read text. Try cat ~/README.txt."],
  ["tree [path]", "Show a directory tree."],
  ["file <path>", "Identify a file or directory."],
  ["open <path>", "Open a file, directory, shortcut or executable."],
])
  register("Filesystem", usage, description, (s, args) =>
    filesystem(s, usage.split(" ")[0], args),
  );

register(
  "System",
  "help [command]",
  "List commands or show usage.",
  (s, [key]) => {
    if (key) {
      const command = commands.get(key);
      if (!command) throw Error("help: no entry for " + key);
      s.line(command.usage, "bright");
      s.line(command.description);
      if (command.aliases.length) s.line("Also: " + command.aliases.join(", "));
      return;
    }
    s.line("Usage: help [command]", "muted");
    const categories = Map.groupBy(visible(), (c) => c.group);
    for (const [group, items] of categories) {
      s.line(group, "category");
      s.line(items.map((c) => c.name).join("  "));
    }
  },
  ["?"],
);
register("System", "whoami", "Show the current user.", (s) => s.line("guest"));
register("System", "hostname", "Show the hostname.", (s) => s.line(hostname));
register("System", "date", "Show local date and time.", (s) =>
  s.line(new Date().toString()),
);
register("System", "echo [text]", "Print text.", (s, args) =>
  s.line(args.join(" ")),
);
register(
  "System",
  "uname [-a]",
  "Show simulated system information.",
  (s, args) => {
    if (args.length && args.join(" ") !== "-a")
      throw Error("Usage: uname [-a]");
    s.line(
      args.length
        ? `Linux ${hostname} 1.0.0-portfolio #1 browser GNU/Linux`
        : "Linux",
    );
  },
);
register("System", "uptime", "Time since boot.", (s) => {
  const seconds = Math.floor((performance.now() - s.start) / 1000);
  s.line(
    "up " +
      Math.floor(seconds / 3600) +
      "h " +
      (Math.floor(seconds / 60) % 60) +
      "m " +
      (seconds % 60) +
      "s",
  );
});
register(
  "System",
  "reboot",
  "Restart the session. Press any key to skip.",
  (s) => s.reboot(),
);
register("System", "exit", "Reset the terminal and return to the page.", (s) =>
  s.exit(),
);
const notices = new Map([
  ["interpreter", "vendor/zmachine/notices.txt"],
  ["zork", "games/zork/LICENSE.txt"],
  ["outfit", "fonts/outfit-license.txt"],
  ["dm-sans", "fonts/dm-sans-license.txt"],
  ["space-grotesk", "fonts/space-grotesk-license.txt"],
]);
register(
  "System",
  "license [name]",
  "List credits or open a notice, e.g. license zork.",
  (s, [key]) => {
    if (key) {
      if (!notices.has(key))
        throw Error("Unknown notice. Type license for names.");
      return s.open(notices.get(key), key);
    }
    s.line(
      "Z-machine · @frotzinc/zmachine and zcode\nChristopher Schweda · includes ZVM random code (MIT)\nZork I · © 2025 Microsoft (MIT)\nNo third-party endorsement implied.",
    );
    s.line("Type license followed by one of:", "muted");
    s.line([...notices.keys()].join("  "));
  },
);
register(
  "Display",
  "theme [green|amber|white]",
  "Show or change phosphor color.",
  (s, [key]) => {
    s.line(theme(key));
  },
);
register("Display", "zoom", "Expand or minimize the computer.", () => toggle());
register("Display", "clear", "Clear the screen.", (s) => s.clear(), ["cls"]);

// Hidden commands still use the same dispatch and help lookup.
function egg(usage, run) {
  register(null, usage, "A small portfolio Easter egg.", (s, args) => {
    const text = args.join(" ");
    if (typeof run === "function") return run(s, text);
    if (text !== usage.split(" ").slice(1).join(" "))
      throw Error("Usage: " + usage);
    s.line(run);
  });
}
egg("sudo", (s, args) => {
  if (args === "hire giuseppe") {
    s.line(
      "Checking candidate credentials......... OK\nVerifying engineering skills........... OK\nEvaluating coffee consumption.......... EXCESSIVE\n\nAuthorization granted.\n\nExcellent decision.",
    );
    s.line(documents.contact);
  } else if (args === "make me a sandwich")
    s.line(
      "Okay.\n    __________\n   /  o  .  o /|\n  /__________/~|\n  |~v~v~v~v~| /\n  |_________|/",
    );
  else
    s.line(
      "guest is not in the sudoers file.\nThis incident will be reported.",
      "error",
    );
});
egg("rm -rf /", (s, args) =>
  s.line(args === "-rf /" ? "Nice try." : "rm: Read-only file system"),
);
egg("make me a sandwich", "What? Make it yourself.");
egg(
  "coffee",
  "    (  )  (\n     )  (  )\n   .--------.\n   |        |==.\n   |  java  |  |\n   |        |=='\n    '------'\n  ============\nBrewing coffee...\nInitializing JVM...\nLoading Spring Boot...\n\nJava runtime initialized successfully.",
);
egg("hello", "Hello, World!");
egg("42", "The answer to life, the universe, and everything.");
egg("su", "Authentication failure.\nHave you tried asking Giuseppe nicely?");
egg(
  "java -version",
  'openjdk version "1.0.espresso"\nHotSpot VM (extra shots, no decaf)',
);
egg("hack", (s) => {
  s.line(
    "Accessing mainframe...\nBypassing imaginary firewall...\nDownloading more RAM...\nLocating employment opportunities...\n\nACCESS GRANTED.",
  );
  hire(s);
});
egg(
  "docker compose up",
  "[+] Running 4/4\n" +
    ["plex", "seerr", "grafana", "nginx"]
      .map((name) => "Container " + name.padEnd(10) + " Started")
      .join("\n") +
    "\nAll systems operational.",
);
egg("git status | git log", (s, args) => {
  if (args === "status")
    s.line(
      "On branch main\nYour branch is up to date with 'origin/main'.\n\nnothing to commit, working tree clean",
    );
  else if (args === "log") {
    s.line("Portfolio milestones · fictional commits", "muted");
    [
      ...projects.map((p) => p.title),
      ...jobs.map((j) => j.title + " · " + j.byline),
    ].forEach((title, i) => {
      const row = s.line(
        (0xc0ffee - i * 1731).toString(16) + " ",
        "executable",
      );
      const message = document.createElement("span");
      message.className = "bright";
      message.textContent = title;
      row.append(message);
    });
  } else throw Error("Try git log or git status");
});
egg("ping localhost", (s, host) => {
  if (host !== "localhost") throw Error("ping: only localhost is simulated");
  s.ping();
});
for (const name of ["matrix", "vim"]) egg(name, (s) => s.launch(name));
