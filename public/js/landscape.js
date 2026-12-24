// Paint once at the current screen density. A fixed seed keeps the ridges
// and stars in the same places through resizes and screen rotations.
const horizon = document.querySelector("#horizon");
const ctx = horizon.getContext("2d");

function paintSky() {
  let seed = 3463;
  function random() {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  }
  const scale = Math.min(devicePixelRatio, 2);
  const w = horizon.clientWidth;
  const h = horizon.clientHeight;
  horizon.width = Math.round(w * scale);
  horizon.height = Math.round(h * scale);
  ctx.scale(scale, scale);

  // A few brighter stars have diffraction spikes.
  for (let i = 0; i < Math.max(95, w * 0.24); i++) {
    const x = random() * w;
    const y = random() * h * 0.77;
    const radius = 0.22 + random() ** 4 * 1.05;
    ctx.fillStyle = i % 3 ? "#fff5cf" : "#e9dbff";
    ctx.globalAlpha = 0.18 + random() * 0.72;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fill();
    if (radius > 1.12) {
      ctx.fillRect(x - 0.38, y - 5, 0.76, 10);
      ctx.fillRect(x - 4, y - 0.38, 8, 0.76);
    }
  }
  ctx.globalAlpha = 1;

  // Midpoint displacement adds successively finer crags to a skyline.
  function ridge(heights, top, base, roughness) {
    let points = heights.map((v) => v * h);
    for (let stride = w / (points.length - 1); stride > 0.95; stride /= 2) {
      const finer = [points[0]];
      for (let i = 1; i < points.length; i++) {
        const jitter = (random() - 0.5) * roughness;
        finer.push((points[i - 1] + points[i]) / 2 + jitter, points[i]);
      }
      points = finer;
      roughness *= 0.57;
    }
    const fill = ctx.createLinearGradient(0, Math.min(...points), 0, h);
    fill.addColorStop(0, top);
    fill.addColorStop(1, base);
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.moveTo(0, h);
    points.forEach((y, i) => ctx.lineTo((w * i) / (points.length - 1), y));
    ctx.lineTo(w, h);
    ctx.fill();
  }
  ridge(
    [0.8, 0.83, 0.78, 0.81, 0.74, 0.8, 0.75, 0.79, 0.84, 0.8, 0.77, 0.72, 0.75],
    "#ba597d",
    "#ffb586",
    h * 0.046,
  );
  ridge(
    [
      0.77, 0.83, 0.76, 0.79, 0.82, 0.78, 0.84, 0.8, 0.87, 0.83, 0.79, 0.74,
      0.67,
    ],
    "#76437c",
    "#d78391",
    h * 0.043,
  );
  ridge(
    [
      0.73, 0.78, 0.83, 0.79, 0.87, 0.82, 0.86, 0.88, 0.91, 0.87, 0.83, 0.76,
      0.77,
    ],
    "#4f3568",
    "#9e537b",
    h * 0.055,
  );
  ridge(
    [
      0.73, 0.82, 0.76, 0.85, 0.8, 0.86, 0.9, 0.92, 0.95, 0.91, 0.88, 0.83,
      0.75,
    ],
    "#362951",
    "#563667",
    h * 0.038,
  );
  ridge(
    [0.79, 0.8, 0.84, 0.83, 0.87, 0.9, 0.92, 0.97, 0.98, 0.94, 0.9, 0.85, 0.79],
    "#241d3b",
    "#231b36",
    h * 0.04,
  );
  ridge(
    [
      0.85, 0.84, 0.9, 0.85, 0.92, 0.94, 0.97, 0.98, 0.99, 0.97, 0.93, 0.91,
      0.86,
    ],
    "#191625",
    "#191625",
    h * 0.023,
  );
  const dusk = ctx.createLinearGradient(0, h * 0.92, 0, h);
  dusk.addColorStop(0, "#19162500");
  dusk.addColorStop(1, "#191625");
  ctx.fillStyle = dusk;
  ctx.fillRect(0, h * 0.92, w, h * 0.08);
}

new ResizeObserver(paintSky).observe(horizon);

// A small amount of depth without repainting the landscape.
const sky = document.querySelector(".sky");
const laptop = sky.querySelector(".laptop");
const motion = matchMedia(
  "(prefers-reduced-motion: no-preference) and (pointer: fine)",
);

function shiftLaptop(x, y) {
  laptop.style.translate = `${x * 5}px ${y * 3}px`;
}

sky.addEventListener("pointermove", (event) => {
  if (!motion.matches) return;
  const box = sky.getBoundingClientRect();
  shiftLaptop(
    (event.clientX / box.width) * 2 - 1,
    ((event.clientY - box.top) / box.height) * 2 - 1,
  );
});
sky.addEventListener("pointerleave", () => shiftLaptop(0, 0));
motion.addEventListener("change", () => shiftLaptop(0, 0));
