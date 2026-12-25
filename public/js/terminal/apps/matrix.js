export function start({ output, signal }) {
  const canvas = document.createElement("canvas");
  canvas.setAttribute("aria-hidden", "true");
  output.append(canvas);
  const ctx = canvas.getContext("2d");
  const still = matchMedia("(prefers-reduced-motion: reduce)");
  const alphabet = "01<>+-/%#{}[]GHJKTUXYZ";
  let columns = [],
    timer;
  function draw() {
    ctx.fillStyle = "#010904";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    for (const col of columns) {
      for (let n = 0; n < col.text.length; n++) {
        ctx.fillStyle =
          n === 0
            ? "#dbffe2"
            : "rgba(42,255,102," + (1 - n / col.text.length) ** 2 + ")";
        ctx.fillText(col.text[n], col.x, col.y - n * 16);
      }
      col.y += col.speed;
      if (col.y > canvas.height + col.text.length * 16)
        col.y = -Math.random() * 80;
    }
  }
  function refresh() {
    clearInterval(timer);
    if (document.hidden || signal.aborted) return;
    draw();
    if (!still.matches) timer = setInterval(draw, 60);
  }
  const observer = new ResizeObserver(() => {
    canvas.width = canvas.clientWidth;
    canvas.height = canvas.clientHeight;
    ctx.font = "14px monospace";
    columns = Array.from({ length: Math.ceil(canvas.width / 15) }, (_, i) => ({
      x: 15 * i,
      y: Math.random() * (canvas.height + 96),
      speed: 3 + Math.random() * 7,
      text: Array.from(
        { length: 8 + Math.random() * 12 },
        () => alphabet[Math.floor(Math.random() * alphabet.length)],
      ),
    }));
    refresh();
  });
  observer.observe(canvas);
  document.addEventListener("visibilitychange", refresh, { signal });
  still.addEventListener("change", refresh, { signal });
  signal.addEventListener(
    "abort",
    () => {
      clearInterval(timer);
      observer.disconnect();
    },
    { once: true },
  );
}
