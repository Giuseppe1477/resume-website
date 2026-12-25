import {
  documents,
  projects,
  resources,
  career,
  manual,
  jobs,
  groups,
  role,
} from "./portfolio.js";
import { filesystem } from "./filesystem.js";
import { theme, crt, toggle } from "./monitor.js";

export const commands = new Map();
function register(group, usage, description, run, aliases = []) {
  const name = usage.split(" ")[0];
  const command = { name, group, usage, description, run, aliases };
  for (const key of [name, ...aliases]) commands.set(key, command);
}
export const visible = () =>
  [...commands.values()].filter((c, i, all) => c.group && all.indexOf(c) === i);

register(
  "Portfolio",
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
    s.line("Choose a command · help [name] for usage", "muted");
    const categories = Map.groupBy(visible(), (c) => c.group);
    for (const [group, items] of categories) {
      s.line(group, "bright");
      const row = s.line();
      for (const c of items) {
        const action =
          c.name === "man"
            ? "man giuseppe"
            : c.usage.includes(" <")
              ? "help " + c.name
              : c.name;
        row.append(s.button(c.name, action), "  ");
      }
    }
  },
  ["?"],
);
for (const [key, description] of Object.entries({
  about: "Professional introduction.",
  experience: "Employment and accomplishments.",
  education: "Education and credentials.",
  skills: "Technical skills by category.",
  contact: "Email, phone, profiles and résumé.",
}))
  register("Portfolio", key, description, (s) => s.portfolio(documents[key]));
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
register("Portfolio", "projects", "Personal and contract projects.", (s) => {
  for (const project of projects) {
    s.line(project.title, "bright");
    s.portfolio(
      project.byline +
        " · " +
        project.summary +
        (project.link ? "\n" + project.link : ""),
    );
    const folder = "~/Projects/" + project.folder;
    s.line().append(s.button("Read more", "cat " + folder + "/README.md"));
  }
});
function hire(s) {
  s.line(
    "Have an engineering role in mind? I'd love to hear about your team.",
    "bright",
  );
  s.portfolio(documents.contact);
}
register("Portfolio", "hire", "Get in touch about opportunities.", hire);
register(
  "Portfolio",
  "career",
  "Estimate professional experience from employment dates.",
  (s) =>
    s.line(
      career() +
        " in engineering, including test automation and DevOps. Excludes the student capstone.",
    ),
);
register(
  "Portfolio",
  "man giuseppe",
  "Read the résumé as a Unix manual.",
  (s, args) => {
    if (args.join(" ") !== "giuseppe") throw Error("Try man giuseppe");
    s.portfolio(manual());
  },
);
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
  ["head [-n N] <file>", "Print the first N lines (default 10)."],
  ["tail [-n N] <file>", "Print the last N lines (default 10)."],
  ["open <path>", "Open a file, directory, shortcut or executable."],
])
  register("Filesystem", usage, description, (s, args) =>
    filesystem(s, usage.split(" ")[0], args),
  );

register("System", "whoami", "Show the current user.", (s) => s.line("guest"));
register("System", "hostname", "Show the hostname.", (s) => s.line("giuseppe"));
register("System", "date", "Show local date and time.", (s) =>
  s.line(new Date().toString()),
);
register("System", "history", "Show recent commands.", (s) =>
  s.line(s.history.map((cmd, i) => i + 1 + "  " + cmd).join("\n")),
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
        ? "Linux giuseppe 1.0.0-portfolio #1 browser GNU/Linux"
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
register("System", "license", "Read software credits and notices.", (s) => {
  s.line(
    "Z-machine · @frotzinc/zmachine and zcode\nChristopher Schweda · includes ZVM random code",
  );
  for (const [label, url] of [
    ["Interpreter notices (MIT)", "vendor/zmachine/notices.txt"],
    ["Zork I · © 2025 Microsoft (MIT)", "games/zork/LICENSE.txt"],
    ["Outfit", "fonts/outfit-license.txt"],
    ["DM Sans", "fonts/dm-sans-license.txt"],
    ["Space Grotesk", "fonts/space-grotesk-license.txt"],
    [
      "Zork I source license (separate content)",
      "https://github.com/historicalsource/zork1/blob/master/LICENSE",
    ],
  ])
    s.line().append(s.link(label, url));
  s.line("No third-party endorsement implied.");
});
register(
  "Display",
  "theme [green|amber|white]",
  "Show or change phosphor color.",
  (s, [key]) => {
    s.line(theme(key));
    if (!key)
      for (const color of ["green", "amber", "white"])
        s.line().append(s.button(color, "theme " + color));
  },
);
register("Display", "crt", "Toggle scanlines, vignette and glow.", (s) =>
  s.line(crt()),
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
    s.portfolio(documents.contact);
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
egg("docker ps | docker compose up", (s, args) => {
  const names = ["plex", "seerr", "grafana", "nginx"];
  if (args === "compose up") {
    s.line(
      "[+] Running 4/4\n" +
        names.map((n) => "Container " + n.padEnd(10) + " Started").join("\n") +
        "\nAll systems operational.",
    );
  } else if (args === "ps") {
    s.line("Rocky Linux 8 · Docker Compose", "muted");
    const table = s.line(
      "ID      IMAGE    STATUS  NAME\n" +
        names
          .map(
            (n, i) =>
              ["ac02f1", "5ee220", "caf024", "808fee"][i] +
              "  " +
              n.padEnd(9) +
              "Up 3h   " +
              n,
          )
          .join("\n"),
    );
    table.className = "containers";
  } else throw Error("Try docker ps or docker compose up");
});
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
egg("neofetch", (s) => {
  const box = s.line("", "fetch");
  const art = document.createElement("span");
  art.className = "muted";
  art.setAttribute("aria-hidden", "true");
  art.textContent =
    " ╭──────────╮\n │ ╭──  ╭── │\n │ │ ┐  │   │\n │ ╰─╯  ╰── │\n ╰──────────╯\n   ╱▔▔▔▔▔▔╲\n  ▔▔▔▔▔▔▔▔▔▔";
  const info = document.createElement("span");
  const title = document.createElement("strong");
  title.textContent = "giuseppe@portfolio\n──────────────────";
  info.append(title);
  const stats = {
    OS: "Giuseppe Linux 1.0",
    Host: "Personal Portfolio",
    Kernel: role,
    Shell: "bash (simulated)",
    Languages: groups.Languages.join(", "),
    Frameworks: groups["Frameworks & runtimes"].join(", "),
    Database: "PostgreSQL",
    Containers: "Docker Compose",
    Cloud: "AWS",
    Uptime: career(),
  };
  for (const [label, value] of Object.entries(stats)) {
    const key = document.createElement("b");
    key.textContent = label + ": ";
    info.append("\n", key, value);
  }
  const palette = document.createElement("span");
  palette.className = "swatches";
  palette.setAttribute("aria-hidden", "true");
  for (const color of [
    "muted",
    "ink",
    "bright",
    "directory",
    "exec",
    "error",
  ]) {
    const chip = document.createElement("i");
    chip.style.background = "var(--" + color + ")";
    palette.append(chip);
  }
  info.append(palette);
  box.append(art, info);
});
egg("ping localhost", (s, host) => {
  if (host !== "localhost") throw Error("ping: only localhost is simulated");
  s.ping();
});
for (const name of ["matrix", "vim"]) egg(name, (s) => s.launch(name));
