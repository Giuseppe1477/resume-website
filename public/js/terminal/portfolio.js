/* Read the same semantic HTML visitors see, including inactive portfolio panels. */
const clean = (element) => element.textContent.trim().replace(/\s+/g, " ");
const read = (selector) => clean(document.querySelector(selector));
const all = (selector) => [...document.querySelectorAll(selector)];
const lines = (items) => items.join("\n");
const sections = (items) => items.join("\n\n");

function article(element) {
  const title = clean(element.querySelector("h3"));
  const folder = title.toLowerCase().replace(/[^a-z0-9_-]+/g, "-");
  const byline = clean(element.querySelector(".byline"));
  const link = element.querySelector(".visit")?.href;
  const summary = clean(element.querySelector("p"));
  const body = lines([
    title,
    byline,
    summary,
    ...[...element.querySelectorAll("li")].map((li) => "• " + clean(li)),
    ...(link ? [link] : []),
  ]);
  return { title, folder, byline, body };
}

export const jobs = all("#experience article").map(article);
export const projects = all("#projects article").map(article);
const name = read("#name");
const role = read(".role");
const address = all("address a");
const handle = (url) => new URL(url).pathname.split("/").filter(Boolean).at(-1);
export const resources = {
  resume: document.querySelector(".actions .primary").href,
  github: document.querySelector('header [aria-label="GitHub"]').href,
  linkedin: document.querySelector('header [aria-label="LinkedIn"]').href,
};
const tags = [...new Set(all(".tags span").map(clean))];
const categories = {
  Languages: ["Java", "Bash", "Python", "C#"],
  "Frameworks & runtimes": [
    "Spring Boot",
    "Hibernate",
    "FastAPI",
    "AngularJS",
    "Node.js",
  ],
  "Data & messaging": ["PostgreSQL", "PostGIS", "Kafka"],
  "Build & testing": ["Gradle", "TestNG", "Selenium"],
};
const groups = Object.fromEntries(
  Object.entries(categories).map(([label, names]) => [
    label,
    names.filter((n) => tags.includes(n)),
  ]),
);
groups["Systems & cloud"] = tags.filter(
  (tag) => !Object.values(categories).flat().includes(tag),
);
export const documents = {
  about: lines([name + " · " + role, read(".location"), read(".intro p")]),
  experience: sections(jobs.map((job) => job.body)),
  education: sections(all(".credentials > div").map(clean)),
  skills: sections(
    Object.entries(groups).map(
      ([category, list]) => category + "\n" + list.join(", "),
    ),
  ),
  contact: lines([
    read(".location"),
    ...address
      .filter((a) => a.matches('[href^="mailto:"], [href^="tel:"]'))
      .map(clean),
    "",
    "Commands to open in a new tab",
    "github    @" + handle(resources.github),
    "linkedin  " + handle(resources.linkedin),
    "resume    Résumé (PDF)",
  ]),
};
