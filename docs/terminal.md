# Giuseppe Linux

Click a command on the computer or focus the glass and type `help`. Try `ls`, then choose a directory and list its contents. On touch devices, **ls** and **help** appear beside the idle prompt after the first command. Use **Expand** or `zoom` for a closer view. Minimize with **Minimize**, `zoom`, Escape or a click on the backdrop. In an app, Escape returns to the shell first.

The terminal runs in the page. It never starts a system shell. Navigation, the résumé PDF, printable content and the public contact links also work independently of it.

[Desktop](screenshots/1440-embedded.png) · [Expanded neofetch](screenshots/neofetch.png) · [Phone](screenshots/390-embedded.png) · [Expanded phone](screenshots/390-expanded.png)

## Files changed

| Path | Change |
| --- | --- |
| `public/index.html`, `public/css/style.css`, `public/js/computer.js` | Replaced the static preview, moved display styling out of the layout and paused pointer movement during interaction. The existing computer SVG is unchanged. |
| `public/css/terminal.css` | Added calibration, palette, CRT effects, controls and responsive expansion. |
| `public/js/terminal/terminal.js`, `commands.js`, `filesystem.js`, `portfolio.js`, `monitor.js` | Added the session, command registry, read-only tree, content extraction, preferences and zoom behavior. |
| `public/js/terminal/apps/game.js`, `matrix.js`, `vim.js` | Added three on-demand apps. |
| `public/vendor/zmachine/machine.js`, `notices.txt` | Added the self-hosted interpreter and attribution. |
| `public/games/zork/zork1.z3`, `LICENSE.txt` | Added copies of the supplied story and notice. |
| `.prettierignore`, `scripts/test-terminal.cjs` | Excluded generated vendor code from formatting and added browser checks. |
| `README.md`, `docs/terminal.md`, `docs/screenshots/` | Updated the entry point and added this guide and the four screenshots above. |

## Controls

- Enter submits a line. Pasting only edits the input. Use single or double quotes to group words. There are no pipelines, scripting, command substitutions, variable expansion or shell escapes.
- Up and Down move through history and recover the draft. The browser handles Left, Right, Home, End, Delete, Backspace, selection and copying.
- Tab completes a command or path at the end of the line. An ambiguous match shows choices. An empty line, no match or a repeated unchanged completion lets Tab leave. Shift+Tab moves backward.
- Ctrl+L clears output. Ctrl+C interrupts ping and apps unless text is selected for copying. **Back to shell** works without a keyboard.
- Long results start at the submitted command. Scroll to read them. Typing brings the prompt back into view. The log and current directory survive opening apps, resizing and expanding.
- Shell input is limited to 512 characters. The most recent 100 commands and up to 240 output rows, 64,000 characters and 800 direct child elements of rows are held in memory. Reloading starts a new session. The only storage keys are `giuseppe.terminal.theme`, `giuseppe.terminal.crt` and `giuseppe.terminal.zork.quetzal`. If storage is blocked, preferences work until reload and persistent saves are unavailable.

## Command reference

Brackets mark optional arguments. All names and paths are case-sensitive.

| Portfolio | Result |
| --- | --- |
| `help [command]`, `?` | Clickable command index or individual usage. Entries that need a file show usage on click. |
| `about` | Introduction and location |
| `resume` | Open the existing PDF in a new tab |
| `experience` | All roles, dates and accomplishments |
| `education` | Education and credentials |
| `skills` | Technology tags grouped by area |
| `projects` | Project summaries, public links and full project notes |
| `contact`, `hire` | Public contacts, with an invitation for `hire` |
| `github`, `linkedin` | Open the public profiles |
| `career` | Approximate time in professional roles. Counts distinct calendar months through last month, including test automation and DevOps, excluding the Prudential capstone. |
| `man giuseppe` | Full résumé as a Unix manual page |

| Filesystem | Result |
| --- | --- |
| `pwd` | Print the absolute working directory |
| `ls [-a] [-l] [path]` | List entries. Use `-a` for dotfiles, `-l` for simulated modes and owner, or `-la` for both. |
| `cd [path]` | Enter a folder. `cd` or `cd ~` returns home, `cd ..` moves up. |
| `cat file ...` | Read up to eight text files |
| `tree [path]` | Show the visible subtree |
| `file path` | Identify the simulated file type |
| `head [-n N] file`, `tail [-n N] file` | First or last N lines, default 10 |
| `open path` | Read text, enter a folder, launch an app or follow a registered PDF or profile link |

| System and display | Result |
| --- | --- |
| `whoami`, `hostname` | Print `guest` or `giuseppe` |
| `date`, `uptime` | Local browser clock or elapsed time since boot |
| `uname`, `uname -a` | Fictional kernel and system information |
| `echo [text]` | Print arguments as plain text |
| `history` | Current command history, including clicked commands |
| `clear`, `cls` | Clear output and keep history |
| `theme`, `theme green`, `theme amber`, `theme white` | Inspect or select a palette |
| `crt` | Toggle glow, scanlines and vignette |
| `zoom` | Switch between embedded and expanded views |
| `reboot` | Reset the session with a brief boot sequence. Use **Skip boot** or press a key. |
| `exit` | Reset to the welcome screen, minimize and release focus |
| `license` | Interpreter attribution, font notices and the separate story source license |

### Hidden commands

These are omitted from the main help list. Networking, Docker, administrative actions and Git output are entirely simulated.

| Try | Discovery |
| --- | --- |
| `sudo`, `su`, `rm -rf /` | Friendly refusals. No reports or changes. |
| `sudo hire giuseppe`, `hack` | Two routes to contact details |
| `coffee`, `java -version` | ASCII espresso and the JVM |
| `docker ps`, `docker compose up` | Fictional container IDs and startup for the four home lab services |
| `neofetch` | GC monitor art, skills, career uptime and palette |
| `ping localhost` | Four loopback replies or interrupt with Ctrl+C |
| `matrix` | Canvas rain. Reduced motion shows a static frame. |
| `vim` | Read-only joke editor. Try `:q`, `:q!`, `:wq` or Escape. |
| `hello`, `42` | Two classic answers |
| `git status`, `git log` | Clean working tree and fictional commits based on the portfolio |
| `make me a sandwich`, `sudo make me a sandwich` | Compare the two authorization levels |
| `ls -a` then `cat .bashrc .secret` | A couple of clues at home |
| `cd Games` then `./zork` | Optional story launcher |

## Read-only filesystem

```text
/
├── home/guest/                     (~)
│   ├── Desktop/
│   │   ├── resume.pdf
│   │   └── github.url
│   ├── Documents/
│   │   ├── about.txt
│   │   ├── experience.txt
│   │   ├── education.txt
│   │   ├── skills.txt
│   │   └── contact.txt
│   ├── Projects/
│   │   ├── mynativeplantlist/README.md
│   │   └── homelab/README.md
│   ├── Games/
│   │   ├── zork*
│   │   └── README.txt
│   ├── README.txt
│   ├── .bashrc
│   └── .secret
├── etc/
│   ├── hostname
│   └── os-release
└── bin/
```

A slash marks a directory and an asterisk marks an executable. Both are visual markers. Clicked listings use paths relative to home or root so old listings keep working after a directory change. Paths resolve only against the object in `filesystem.js`. The empty `/bin` is decorative. There is no mapping from shell input to the host filesystem or to fetch URLs.

## Maintenance

All JavaScript paths below are relative to `public/js/terminal/`.

- **Content** comes from `public/index.html`. Keep the existing article structure with a byline, title, introductory paragraph, bullets, skill tags and optional public visit link. `portfolio.js` reads hidden panels too. Project titles become lowercase directory names with punctuation and spaces replaced by hyphens. Keep these names unique. Add skill categories there as needed. Career calculations expect the existing English month abbreviations and date separator.
- **Commands** go in `commands.js`. The first word of the usage string is the lookup key. The group controls visibility. Use `null` for hidden commands. The optional last argument lists aliases.

```js
register("System", "greet [name]", "Print a greeting.", (shell, args) => {
  shell.line("Hello, " + (args.join(" ") || "guest"));
}, ["hi"]);
```

- **Files** go in the `root` object in `filesystem.js`. For example, `Notes: { "intro.txt": "Hello" }` adds a folder and text file. Use simple names without spaces or shell punctuation. A shortcut takes `{ href: resources.github, type: "Internet shortcut" }`. Only use trusted links defined by the page. Print arbitrary text with `shell.line`. Keep clickable actions restricted to commands and targets you define.
- **Apps** have a file such as `apps/demo.js`. Register `["demo", () => import("./apps/demo.js")]` in the `apps` map in `terminal.js`, then add `demo: { app: "demo" }` under Games. The shared host provides a separate log and input, a back button and an abort signal. Use the signal for event listeners, request cancellation and timer cleanup. After every asynchronous load, check `signal.aborted` before updating the view.

```js
export function start({ output, read, finish }) {
  output.textContent = "Type quit to return.";
  read(line => {
    if (line === "quit") return finish();
    output.append("\n" + line);
  });
}
```

### Glass calibration

The existing `public/images/computer.svg` uses a 600 × 450 viewBox. The case has depth but the front glass is an axis-aligned rounded rectangle. No perspective correction is needed. The centered background uses `contain` and its wrapper has the same 4:3 aspect ratio, so no cropping or letterboxing occurs.

In `public/css/terminal.css`, set `--x`, `--y`, `--w`, `--h` and `--radius` on `.screen` to the SVG glass rectangle's x, y, width, height and rx. They currently read 66, 26, 428, 304 and 21. Horizontal percentages divide by 600 and vertical percentages divide by 450. The two radius percentages divide by the glass dimensions so both axes match the same 21-unit curve. Change the source values together if the illustration changes, then update the expected geometry in the browser test. Avoid viewport-specific nudges.

Expansion moves the same DOM using a transform between measured rectangles. Below 690 CSS pixels wide or 570 high in expanded view, the glass fills the available space without the cabinet. Visual viewport changes accommodate the on-screen keyboard. Reduced motion skips the transition and blinking.

## Optional licensed story

The supplied `zork/zork1.z3` and `zork/LICENSE.txt` were copied unchanged into `public/games/zork/`. The served story matches [the compiled file in the historical source repository](https://github.com/historicalsource/zork1/tree/master/COMPILED) at Git blob `e447402828441d44375b2b067befcd0ef02b37b7`, release 119. The [supplied MIT license](../public/games/zork/LICENSE.txt) credits Microsoft, 2025. No artwork or packaging is included. Only the copies in `public/` are served.

To install or replace a story in a checkout without these assets, follow these steps.

1. Supply a trusted raw **version 3 Z-machine** story for which you have web redistribution rights. Put `zork1.z3` in `public/games/zork/`. ZIP, Blorb, source files and disk images are unsupported.
2. Set `const storyFile = "zork1.z3"` in `apps/game.js`. A different local filename may use letters, numbers, underscores and hyphens with the same suffix. The fixed directory is relative to the module. No command or storage value can change the URL.
3. Include any notices required for your specific content and link them from `license`. Everything under `public/` is served publicly and included in ZIP exports.
4. Reload and try `~/Games/zork`, `/home/guest/Games/zork` or `./zork` inside Games. The game receives its own line input. Use the story's save and restore commands where supported. One Quetzal slot is kept per browser origin, and the interpreter checks story identity. **Back to shell**, Escape and Ctrl+C return to the same shell. Set the filename back to `null` and remove the public story to disable distribution.

Consult the [historical source repository](https://github.com/historicalsource/zork1), its [MIT license](https://github.com/historicalsource/zork1/blob/master/LICENSE) and [Microsoft’s release announcement](https://opensource.microsoft.com/blog/2025/11/20/preserving-code-that-shaped-generations-zork-i-ii-and-iii-go-open-source/). Check the provenance and terms of the exact file you supply. This portfolio has no implied endorsement.

## Dependencies

The on-demand browser module in `public/vendor/zmachine/machine.js` contains the Machine entry from [@frotzinc/zmachine 0.2.0](https://www.npmjs.com/package/@frotzinc/zmachine/v/0.2.0) and @frotzinc/zcode 0.5.0. Both are MIT licensed. The [local notices](../public/vendor/zmachine/notices.txt) include Christopher Schweda, the [ZVM contributors](https://github.com/curiousdannii/ifvms.js/blob/master/LICENSE) and the public-domain random number generator credit. Existing font notices remain in `public/fonts/`. The terminal uses system monospace fonts.

No build step is required. To reproduce the vendored file only, use the esbuild executable already installed with Wrangler from the repository root. Preserve notices when updating.

```sh
npm install --prefix .wrangler/terminal-vendor --no-audit --no-fund --ignore-scripts @frotzinc/zmachine@0.2.0
npx --no-install esbuild ./.wrangler/terminal-vendor/node_modules/@frotzinc/zmachine/dist/machine.js --bundle --format=esm --minify --outfile=public/vendor/zmachine/machine.js
```

## Local verification

Run `npm ci` once and `npm start` from the root. Visit [the local preview](http://127.0.0.1:8787/). Use `npm run check` for Wrangler’s dry run. Use `npm stop` when finished with a preview you started.

The optional checks require Chrome and Playwright Core. To run them in PowerShell without changing project dependencies, use the following commands. Run against the default configuration with the supplied story enabled. The test also injects a synthetic Z-code fixture and a deliberate 404 into browser responses only.

```powershell
npm install --prefix .wrangler/preview-tools --no-audit --no-fund --ignore-scripts playwright-core@1.66.1
$env:NODE_PATH = (Resolve-Path .wrangler/preview-tools/node_modules).Path
node scripts/test-terminal.cjs
```

Inspect the screenshots in `.wrangler/terminal-shots/`. Check each bezel edge, the last prompt, the viewport after closing and text selection. Also check a physical phone with its keyboard open, native browser zoom and a screen reader before publishing. The automated tests use Chrome emulation, CSS zoom and page scaling. They stub outbound window opens and check their destinations, fetch the PDF locally and test both the supplied story and a synthetic read/save/restore program.
