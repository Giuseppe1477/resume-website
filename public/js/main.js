// Without JavaScript every entry remains readable and its anchor still works.
const work = document.querySelector("#work");
const categories = work.querySelector(".categories");

function select(group, target) {
  for (const link of group.querySelectorAll("a")) {
    const panel = document.querySelector(link.hash);
    panel.hidden = panel !== target;
    if (panel === target) link.setAttribute("aria-current", "location");
    else link.removeAttribute("aria-current");
  }
}

function show(target) {
  const section = target.closest("main section");
  select(categories, section);
  const choices = section.querySelector(".choices");
  if (choices) {
    const entry =
      target === section ? section.querySelector("article") : target;
    select(choices, entry);
  }
}

for (const group of work.querySelectorAll("nav")) {
  const links = [...group.querySelectorAll("a")];
  group.addEventListener("keydown", (event) => {
    const index = links.indexOf(event.target);
    const next = {
      ArrowLeft: index - 1,
      ArrowUp: index - 1,
      ArrowRight: index + 1,
      ArrowDown: index + 1,
      Home: 0,
      End: links.length - 1,
    }[event.key];
    if (
      next === undefined ||
      index === -1 ||
      event.altKey ||
      event.metaKey ||
      event.ctrlKey
    )
      return;
    event.preventDefault();
    const link = links[(next + links.length) % links.length];
    link.focus({ preventScroll: true });
    link.click();
  });
}

document.addEventListener("click", (event) => {
  const link = event.target.closest('a[href^="#"]');
  if (
    !link ||
    event.defaultPrevented ||
    event.button ||
    event.metaKey ||
    event.ctrlKey ||
    event.shiftKey ||
    event.altKey
  )
    return;
  let target = document.querySelector(link.hash);
  if (!target || !work.contains(target)) return;
  event.preventDefault();

  // Remember each category's last entry and give it a shareable address.
  if (categories.contains(link)) {
    const previous = target.querySelector("article:not([hidden])");
    if (previous && previous !== target.querySelector("article"))
      target = previous;
  }
  show(target);
  const hash = "#" + target.id;
  if (location.hash !== hash) history.pushState(null, "", hash);
  if (!work.contains(link)) {
    categories.querySelector("[aria-current]").focus({ preventScroll: true });
  }
  const bounds = work.getBoundingClientRect();
  if (bounds.top < 0 || bounds.bottom > innerHeight || !work.contains(link)) {
    work.scrollIntoView({ block: "start" });
  }
});

function restore() {
  const target = document.getElementById(location.hash.slice(1));
  if (target?.matches("main section,main article")) {
    show(target);
    work.scrollIntoView({ block: "start", behavior: "instant" });
  } else if (!location.hash) {
    show(work.querySelector("section"));
  }
}

work.classList.add("enhanced");
show(work.querySelector("section"));
restore();
window.addEventListener("hashchange", restore);
