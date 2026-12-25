const hero = document.querySelector(".hero");
const computer = hero.querySelector(".computer");
const motion = matchMedia(
  "(prefers-reduced-motion: no-preference) and (pointer: fine)",
);

function shiftComputer(x, y) {
  computer.style.translate = `${x * 5}px ${y * 3}px`;
}

hero.addEventListener("pointermove", (event) => {
  if (
    !motion.matches ||
    computer.matches(":focus-within, :hover") ||
    computer.closest(".expanded")
  )
    return;
  const box = hero.getBoundingClientRect();
  shiftComputer(
    (event.clientX / box.width) * 2 - 1,
    ((event.clientY - box.top) / box.height) * 2 - 1,
  );
});
hero.addEventListener("pointerleave", () => shiftComputer(0, 0));
motion.addEventListener("change", () => shiftComputer(0, 0));
