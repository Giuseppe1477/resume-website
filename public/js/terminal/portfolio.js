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
  return {
    title,
    folder,
    byline,
    body,
    link,
    id: element.id,
    summary,
  };
}

export const jobs = all("#experience article").map(article);
export const projects = all("#projects article").map(article);
export const name = read("#name");
export const role = read(".role");
const address = all("address a");
export const resources = {
  resume: document.querySelector(".actions .primary").href,
  github: document.querySelector('header [aria-label="GitHub"]').href,
  linkedin: document.querySelector('header [aria-label="LinkedIn"]').href,
};
export const links = new Map(address.map((a) => [clean(a), a.href]));
for (const url of [
  ...Object.values(resources),
  ...projects.map((p) => p.link).filter(Boolean),
])
  links.set(url, url);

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
export const groups = Object.fromEntries(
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
  contact: lines([read(".location"), ...address.map(clean)]),
};

// Count unique months of employment. The student capstone is shown separately on the résumé.
export function career(now = new Date()) {
  const current = now.getFullYear() * 12 + now.getMonth();
  const months = new Set();
  function month(value) {
    if (value === "Present") return current;
    const [abbr, year] = value.split(" ");
    const index = "Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec"
      .split(" ")
      .indexOf(abbr);
    if (index < 0 || !/^\d{4}$/.test(year))
      throw Error("Employment dates unavailable");
    return Number(year) * 12 + index;
  }
  for (const job of jobs) {
    if (job.id === "prudential") continue;
    const [start, end] = job.byline.split(" · ").at(-1).split(" – ").map(month);
    for (let n = start; n <= Math.min(current - 1, end); n++) months.add(n);
  }
  const years = Math.floor(months.size / 12),
    rest = months.size % 12;
  return (
    "≈ " +
    years +
    " year" +
    (years === 1 ? "" : "s") +
    (rest ? " " + rest + " month" + (rest === 1 ? "" : "s") : "")
  );
}

export function manual() {
  return sections([
    "GIUSEPPE(1)  USER COMMANDS  GIUSEPPE(1)",
    "NAME\n    " + name + " - " + role,
    "SYNOPSIS\n    giuseppe [--develop] [--debug] [--deploy]",
    "DESCRIPTION\n" + documents.about,
    "EXPERIENCE\n" + documents.experience,
    "TECHNICAL SKILLS\n" + documents.skills,
    "PROJECTS\n" + sections(projects.map((p) => p.body)),
    "EDUCATION\n" + documents.education,
    "SEE ALSO\n    github, linkedin, projects, contact, hire",
    "AUTHOR\n    " + name,
  ]);
}
