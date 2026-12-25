# Giuseppe Celentano’s résumé website

Cloudflare Workers serves the files in `public/` as [static assets](https://developers.cloudflare.com/workers/static-assets/get-started/). The site uses plain HTML, CSS, and JavaScript. It needs no build step or server-side script.

## Local development

Use Node.js 24 with npm. Run `npm ci` once from the repository root to install dependencies.

| Command | What it does |
| --- | --- |
| `npm start` | Starts Wrangler in the background at [http://127.0.0.1:8787](http://127.0.0.1:8787) and returns control to the terminal. |
| `npm stop` | Stops the background preview started from this checkout. |
| `npm run dev` | Runs Wrangler in the foreground with live logs. Press Ctrl+C in that terminal to stop it. |

Use one preview mode at a time. Edit files in `public/` and refresh the browser to see changes. Background logs are in `.wrangler/preview.log`.

| Path | Contents |
| --- | --- |
| `public/index.html` | Page content and links |
| `public/css/style.css` | Layout, typography, and responsive styles |
| `public/js/main.js` | Section navigation, keyboard controls, and links to individual roles and projects |
| `public/js/computer.js` | Subtle pointer movement for the computer in the hero |
| `public/fonts/` | Local fonts and their licenses |
| `public/images/` | Site illustrations |
| `public/Giuseppe-Celentano-Resume.pdf` | Résumé that opens in a new browser tab |
| `public/_headers` | Inline PDF display for Cloudflare static assets |
| `wrangler.jsonc` | Worker name, compatibility date, and public directory |

Replace the PDF in place to keep existing résumé links working. Keep private files outside `public/`.

Run `npm run format` to format the HTML, CSS, and JavaScript. Run `npm run check` for a Wrangler deployment dry run.

## Computer screen

Click the computer screen and type `help` at the `guest@local:~$` prompt. Use **Expand** or `zoom` to see more text at the same font size. The shell and its read-only filesystem run entirely in the browser. Portfolio text comes from this page’s HTML.

See the [terminal guide](docs/terminal.md) for commands, Easter eggs, monitor calibration, optional story setup, licenses and browser tests. The interpreter and the separately supplied Zork I story load only on launch.

## Deployment

To publish to the configured Cloudflare Worker, sign in with `npx wrangler login` and run `npm run deploy`. Wrangler uploads `public/` directly.

To package the site for a ZIP upload such as [Cloudflare Pages Direct Upload](https://developers.cloudflare.com/pages/get-started/direct-upload/), run `npm run zip`. This replaces `dist/resume-website.zip` with the current contents of `public/`, including `index.html` and `_headers` at the archive root. Creating the ZIP does not publish anything.

For [Workers Builds](https://developers.cloudflare.com/workers/ci-cd/builds/configuration/), connect the Git repository in Cloudflare and use these settings.

| Setting | Value |
| --- | --- |
| Worker name | `resume-website` (must match `wrangler.jsonc`) |
| Production branch | `main` |
| Root directory | Repository root |
| Build command | Leave blank |
| Deploy command | `npm run deploy` |
