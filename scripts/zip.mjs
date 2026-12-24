import { mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, relative, sep } from "node:path";
import { zipSync } from "fflate";

const files = Object.create(null);
for (const entry of readdirSync("public", {
  recursive: true,
  withFileTypes: true,
})) {
  if (!entry.isFile()) continue;
  const path = join(entry.parentPath, entry.name);
  const name = relative("public", path).split(sep).join("/");
  files[name] = readFileSync(path);
}

if (!files["index.html"]) throw new Error("Missing public/index.html");
mkdirSync("dist", { recursive: true });
writeFileSync("dist/resume-website.zip", zipSync(files));
console.log(
  `Created dist/resume-website.zip (${Object.keys(files).length} files)`,
);
