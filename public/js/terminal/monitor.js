const station = document.querySelector(".station");
const computer = station.querySelector(".computer");
const screen = station.querySelector(".screen");
const zoom = station.querySelector("#zoom");
const viewport = window.visualViewport;
const themes = ["green", "amber", "white"];
const prefix = "giuseppe.terminal.";
let previous, scroll, animation;

export function storage(key, value) {
  try {
    if (value === undefined) return localStorage.getItem(prefix + key);
    localStorage.setItem(prefix + key, value);
    return true;
  } catch {
    return null;
  }
}

const saved = storage("theme");
if (themes.includes(saved)) screen.dataset.theme = saved;
screen.classList.toggle("flat", storage("crt") === "off");

export function theme(name) {
  if (name && !themes.includes(name))
    throw Error("theme: choose green, amber or white");
  if (name) {
    screen.dataset.theme = name;
    storage("theme", name);
  }
  return "Theme: " + screen.dataset.theme + " (" + themes.join(", ") + ")";
}
export function crt() {
  const state = screen.classList.toggle("flat") ? "off" : "on";
  storage("crt", state);
  return "CRT effects " + state;
}

function fit() {
  if (station.classList.contains("expanded")) {
    const wasTyping = document.activeElement.matches("#command");
    station.style.setProperty("--view", viewport.height + "px");
    station.style.setProperty("--top", viewport.offsetTop + "px");
    if (wasTyping) {
      const terminal = screen.querySelector("#terminal");
      terminal.scrollTop = terminal.scrollHeight;
    }
  } else if (
    screen.contains(document.activeElement) &&
    document.activeElement.matches("input")
  ) {
    const rect = document.activeElement.getBoundingClientRect();
    const delta = rect.bottom - viewport.offsetTop - viewport.height + 12;
    if (delta > 0 && viewport.scale === 1)
      window.scrollBy({ top: delta, behavior: "instant" });
  }
}
viewport?.addEventListener("resize", fit);
viewport?.addEventListener("scroll", () => {
  if (station.classList.contains("expanded")) fit();
});

const background = document.querySelectorAll(
  ".hero > header, .hero > .intro, #work, footer",
);
export function toggle(expand = !station.classList.contains("expanded")) {
  if (expand === station.classList.contains("expanded")) return;
  animation?.cancel();
  const before = computer.getBoundingClientRect();
  const scroller = screen.querySelector("#application[hidden]")
    ? screen.querySelector("#terminal")
    : screen.querySelector(".app-output");
  const bottom =
    scroller &&
    scroller.scrollHeight - scroller.scrollTop <= scroller.clientHeight + 2;
  if (expand) {
    previous = document.activeElement;
    scroll = window.scrollY;
  }
  computer.style.translate = "";
  station.classList.add("used");
  station.classList.toggle("expanded", expand);
  station.setAttribute("role", expand ? "dialog" : "region");
  if (expand) station.setAttribute("aria-modal", "true");
  else station.removeAttribute("aria-modal");
  for (const node of background) node.inert = expand;
  zoom.setAttribute("aria-expanded", expand);
  zoom.querySelector("span").textContent = expand ? "Minimize" : "Expand";
  if (viewport && expand) fit();
  const after = computer.getBoundingClientRect();
  if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
    const dx = before.x - after.x + (before.width - after.width) / 2;
    const dy = before.y - after.y + (before.height - after.height) / 2;
    // Apply the embedded centering offset outside the scale on the way back.
    const center = expand ? "" : "translateX(-50%) ";
    const scale = before.width / after.width;
    animation = computer.animate(
      [
        {
          transform: center + `translate(${dx}px,${dy}px) scale(${scale})`,
        },
        { transform: center + "translate(0,0) scale(1)" },
      ],
      { duration: 320, easing: "cubic-bezier(.22,.72,.24,1)" },
    );
  }
  if (!expand) {
    window.scrollTo({ top: scroll, behavior: "instant" });
    (previous?.isConnected && previous !== document.body
      ? previous
      : zoom
    ).focus({ preventScroll: true });
  } else if (!screen.contains(document.activeElement))
    zoom.focus({ preventScroll: true });
  if (bottom) scroller.scrollTop = scroller.scrollHeight;
}
zoom.hidden = false;
zoom.addEventListener("click", () => toggle());
station.addEventListener("click", (event) => {
  if (event.target === station) toggle(false);
  if (event.target === computer && station.classList.contains("expanded"))
    zoom.focus({ preventScroll: true });
});
station.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && !event.defaultPrevented) toggle(false);
});
