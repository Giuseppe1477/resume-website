# Giuseppe Celentano’s résumé website

Cloudflare Workers serves the files in `public/` as [static assets](https://developers.cloudflare.com/workers/static-assets/get-started/). The site uses plain HTML, CSS, and JavaScript. It needs no build step or server-side script.

## Local development

Use Node.js 24 with npm. From the repository root, run

```sh
npm ci
npm run dev
```

Open the local URL printed by Wrangler. Edit the files in `public/` directly.

| Path | Contents |
| --- | --- |
| `public/index.html` | Page content and links |
| `public/css/style.css` | Layout, typography, and responsive styles |
| `public/js/main.js` | Section navigation, keyboard controls, and links to individual roles and projects |
| `public/js/landscape.js` | Star field, mountain layers, and pointer movement |
| `public/fonts/` | Local fonts and their licenses |
| `public/images/` | Site illustrations |
| `public/Giuseppe-Celentano-Resume.pdf` | Résumé that opens in a new browser tab |
| `public/_headers` | Inline PDF display for Cloudflare static assets |
| `wrangler.jsonc` | Worker name, compatibility date, and public directory |

Replace the PDF in place to keep existing résumé links working. Keep private files outside `public/`.

Run `npm run format` to format the HTML, CSS, and JavaScript. Run `npm run check` for a Wrangler deployment dry run.

## Deployment

For a manual deployment, sign in with `npx wrangler login` and run `npm run deploy`.

For [Workers Builds](https://developers.cloudflare.com/workers/ci-cd/builds/configuration/), connect the Git repository in Cloudflare and use these settings.

| Setting | Value |
| --- | --- |
| Worker name | `resume-website` (must match `wrangler.jsonc`) |
| Production branch | `main` |
| Root directory | Repository root |
| Build command | Leave blank |
| Deploy command | `npm run deploy` |
