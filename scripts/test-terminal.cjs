/* Optional browser checks. See docs/terminal.md for setup. */
const assert = require("node:assert/strict");
const fs = require("node:fs");
const { chromium } = require("playwright-core");
const base = "http://127.0.0.1:8787/";
const shots = ".wrangler/terminal-shots";
const sizes = [
  [1920, 1080],
  [1440, 900],
  [1366, 768],
  [1280, 720],
  [1024, 768],
  [768, 1024],
  [430, 932],
  [390, 844],
  [375, 667],
  [320, 640],
  [701, 900],
  [844, 390],
];
const errors = [];

// Synthetic v3 program: print '>', read, save, read, restore, quit on failure.
// Successful restore jumps back to the second read. No story data is used.
function fixture() {
  const bytes = Buffer.alloc(1024);
  bytes[0] = 3;
  for (const [offset, value] of [
    [4, 800],
    [6, 800],
    [8, 768],
    [10, 64],
    [12, 256],
    [14, 768],
    [26, 512],
  ])
    bytes.writeUInt16BE(value, offset);
  bytes[144] = 32;
  bytes[192] = 5;
  bytes[769] = 4;
  const read = [0xe4, 0x5f, 144, 192];
  bytes.set(
    [0xe5, 0x7f, 62, ...read, 0xb5, 0xc2, ...read, 0xb6, 0xc2, 0xba],
    800,
  );
  return bytes;
}

async function run(browser) {
  fs.mkdirSync(shots, { recursive: true });
  const page = await browser.newPage({ reducedMotion: "reduce" });
  page.setDefaultTimeout(4500);
  const requests = [];
  page.on("request", (req) => requests.push(req.url()));
  page.on("console", (msg) => {
    if (msg.type() === "error") errors.push(msg.text());
  });
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto(base);
  await page.evaluate(() => document.fonts.ready);
  const field = page.locator("#command"),
    output = page.locator("#output"),
    zoom = page.locator("#zoom");
  const press = (key) => page.keyboard.press(key);
  const type = async (text) => {
    await field.fill(text);
    await press("Enter");
  };
  const check = async (text, match) => {
    await type(text);
    const response = await output.evaluate((el) => {
      const nodes = [...el.children];
      return nodes
        .slice(nodes.findLastIndex((e) => e.matches(".echo")) + 1)
        .map((e) => e.textContent)
        .join("\n");
    });
    assert.match(response, match, text + " produced " + response.slice(0, 150));
  };
  const shot = (name) => page.screenshot({ path: shots + "/" + name + ".png" });
  const measure = async () => {
    const values = await page.evaluate(() => {
      const t = document.querySelector("#terminal");
      const c = document.querySelector(".computer").getBoundingClientRect();
      const s = document.querySelector(".screen").getBoundingClientRect();
      const k = c.width / 600;
      const glass = [s.left - c.left, s.top - c.top, s.width, s.height];
      return {
        x: t.scrollWidth - t.clientWidth,
        y: t.scrollHeight - t.clientHeight,
        body: document.body.scrollWidth - document.body.clientWidth,
        error: Math.max(
          ...glass.map((v, i) => Math.abs(v - [66, 26, 428, 304][i] * k)),
        ),
        bezel:
          getComputedStyle(document.querySelector(".computer"))
            .backgroundImage !== "none",
        prompt:
          document.querySelector("#command").getBoundingClientRect().bottom -
          s.bottom,
      };
    });
    assert(
      values.body <= 1 &&
        values.x <= 1 &&
        values.y <= 1 &&
        values.prompt <= 0 &&
        (!values.bezel || values.error < 0.15),
      JSON.stringify(values),
    );
  };
  assert.equal(
    await page.evaluate(() => document.activeElement.tagName),
    "BODY",
  );
  for (const [width, height] of sizes) {
    await page.mouse.move(0, 0);
    await page.evaluate(() => document.activeElement.blur());
    console.log(width, height);
    await page.setViewportSize({ width, height });
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
    await measure();
    if (width < 701) await page.locator(".computer").scrollIntoViewIfNeeded();
    const font = () =>
      page.locator("#terminal").evaluate((el) => getComputedStyle(el).fontSize);
    const embeddedSize = await font();
    await shot(width + "-embedded");
    const scroll = await page.evaluate(() => scrollY);
    await zoom.click();
    await page.mouse.move(0, 0);
    await measure();
    assert.equal(await font(), embeddedSize);
    await shot(width + "-expanded");
    await press("Escape");
    assert.equal(await zoom.getAttribute("aria-expanded"), "false");
    assert.equal(await page.evaluate(() => scrollY), scroll);
    for (const [partial, expected] of [
      ["cat ~/Documents/exp", "cat ~/Documents/experience.txt "],
      [
        "cat ~/Projects/mynativeplantlist/R",
        "cat ~/Projects/mynativeplantlist/README.md ",
      ],
    ]) {
      await field.fill(partial);
      await press("Tab");
      assert.equal(await field.inputValue(), expected);
      assert(
        await field.evaluate(
          (el) =>
            el.selectionEnd === el.value.length &&
            el.scrollWidth <= el.clientWidth + 1 &&
            el.scrollHeight <= el.clientHeight + 1 &&
            el.getBoundingClientRect().bottom <=
              el.closest(".screen").getBoundingClientRect().bottom,
        ),
      );
    }
    await field.fill("");
  }
  assert(!requests.some((url) => /vendor|apps|games/.test(url)));
  await page.setViewportSize({ width: 1440, height: 900 });
  for (const scale of [0.8, 1.25, 1.5, 2]) {
    await page.evaluate((z) => (document.body.style.zoom = z), scale);
    await measure();
  }
  await page.evaluate(() => (document.body.style.zoom = ""));
  assert.equal(await page.locator("#prompt").innerText(), "guest@local:~$");
  await page.locator(".welcome dt").first().click();
  assert(await field.evaluate((el) => el.matches(":focus")));
  assert.doesNotMatch(await output.innerText(), /VES LLC/);
  await check("about", /VES LLC/);
  await page.locator("h1 span").click();
  assert(!(await field.evaluate((el) => el.matches(":focus"))));
  await page.locator(".monitor-bar strong").click();
  assert(await field.evaluate((el) => el.matches(":focus")));
  const cases = [
    ["help", /Filesystem/],
    ["help cd", /Change directory/],
    ["about", /Parrish/],
    ["cat Documents/experience.txt", /Prudential/],
    ["cat Documents/education.txt", /New Jersey/],
    ["cat Documents/skills.txt", /Hibernate/],
    ["contact", /@thecelentanos/],
    ["hire", /engineering role/],
    ["man giuseppe", /command not found/],
    ["whoami", /^guest$/],
    ["hostname", /^local$/],
    ["date", /GMT/],
    ["uptime", /up /],
    ["history", /command not found/],
    ["echo 'a b' \"c d\"", /^a b c d$/],
    ["uname", /^Linux$/],
    ["uname -a", /Linux local .*GNU/],
    ["license", /MIT/],
    ["pwd", /^\/home\/guest$/],
    ["ls", /Desktop/],
    ["ls -l", /dr-x/],
    ["ls -a", /\.secret/],
    ["ls -la", /bashrc/],
    ["tree /", /os-release/],
    ["file Games/zork", /executable/],
    ["cat .bashrc .secret", /sudo hire/],
    ["open README.txt", /read-only/],
    ["head -n 1 README.txt", /command not found/],
    ["tail -n 1 README.txt", /command not found/],
    ["cat Projects/homelab/README.md", /Rocky/],
    ["cat Projects/mynativeplantlist/README.md", /PostGIS/],
    ["cd invalid", /No such file/],
    ["cd README.txt", /Not a directory/],
    ["cat /etc/passwd", /No such file/],
    ["cat README.txt/..", /Not a directory/],
    ["open https://example.org", /No such file/],
    ["cat __proto__", /No such file/],
    ["constructor", /command not found/],
    ["echo '", /unmatched/],
    ["sudo", /sudoers/],
    ["sudo hire giuseppe", /EXCESSIVE/],
    ["rm -rf /", /Nice try/],
    ["coffee", /JVM/],
    ["docker ps", /Usage: docker compose up/],
    ["docker compose up", /4\/4[\s\S]*seerr/],
    ["ping example.org", /only localhost/],
    ["hello", /Hello, World/],
    ["42", /universe/],
    ["git status", /working tree clean/],
    ["git log", /VES LLC/],
    ["hack", /ACCESS GRANTED/],
    ["su", /Authentication failure/],
    ["java -version", /espresso/],
    ["make me a sandwich", /Make it yourself/],
    ["sudo make me a sandwich", /Okay/],
    ["theme", /green/],
    ["theme invalid", /choose/],
    ["theme amber", /Theme: amber/],
    ["theme white", /Theme: white/],
    ["theme green", /Theme: green/],
    ["crt", /command not found/],
    ["echo <img src=x onerror=alert(1)>", /<img/],
    ["echo javascript:alert(2)", /javascript:/],
  ];
  for (const pair of cases) await check(...pair);
  const removed = [
    "experience",
    "education",
    "skills",
    "projects",
    "career",
    "neofetch",
  ];
  for (const name of removed) await check(name, /command not found/);
  await type("help");
  assert.deepEqual(
    await output
      .locator(".category")
      .evaluateAll((rows) => rows.slice(-4).map((row) => row.textContent)),
    ["Portfolio", "Filesystem", "System", "Display"],
  );
  const groups = await output
    .locator(".category")
    .evaluateAll((rows) =>
      rows
        .slice(-4)
        .map((row) => row.nextElementSibling.textContent.split(/\s+/)),
    );
  assert.deepEqual(
    groups.map((names) => names.includes("help")),
    [false, false, true, false],
  );
  assert(!groups.flat().some((name) => removed.includes(name)));
  assert.equal(await output.locator("button, a").count(), 0);
  await check(
    "contact",
    /github +@Giuseppe1477[\s\S]*linkedin +giuseppe-celentano/,
  );
  assert.equal(
    await output.locator("img,script,[href^='javascript:']").count(),
    0,
  );
  assert(requests.every((url) => url.startsWith(base)));
  await page.evaluate(() => {
    window.open = (...args) => window.opened.push(args);
    window.opened = [];
  });
  for (const key of [
    "resume",
    "github",
    "linkedin",
    "open ~/Desktop/resume.pdf",
    "open Desktop/github.url",
    "license zork",
  ])
    await type(key);
  const urls = await page.evaluate(() => window.opened);
  assert.deepEqual(
    urls.map((args) => args[0]),
    [
      base + "Giuseppe-Celentano-Resume.pdf",
      "https://github.com/Giuseppe1477",
      "https://www.linkedin.com/in/giuseppe-celentano/",
      base + "Giuseppe-Celentano-Resume.pdf",
      "https://github.com/Giuseppe1477",
      "games/zork/LICENSE.txt",
    ],
  );
  assert(urls.every((args) => args[2].includes("noopener")));
  const pdf = await page.request.get(urls[0][0]);
  assert.equal((await pdf.body()).subarray(0, 4).toString(), "%PDF");
  assert.equal(pdf.headers()["content-disposition"], "inline");

  await type("clear");
  assert.equal(await output.innerText(), "");
  await field.focus();
  await page.keyboard.insertText("echo pasted\nwhoami");
  assert.equal(await output.innerText(), "");
  assert.match(await field.inputValue(), /^echo pasted ?whoami$/);
  await field.fill("hel");
  await press("Tab");
  assert.equal(await field.inputValue(), "help ");
  await field.fill("cd D");
  await press("Tab");
  await press("Tab");
  await field.fill("cd Doc");
  await press("Tab");
  assert.equal(await field.inputValue(), "cd Documents/");
  await press("Enter");
  await check("pwd", /guest\/Documents/);
  await field.fill("cat ex");
  await press("Tab");
  assert.equal(await field.inputValue(), "cat experience.txt ");
  await press("Enter");
  await press("ArrowUp");
  assert.equal(await field.inputValue(), "");
  await press("ArrowDown");
  assert.equal(await field.inputValue(), "");
  await field.fill("abc");
  await press("Home");
  await press("Delete");
  await press("End");
  await press("ArrowLeft");
  await press("ArrowRight");
  await press("Backspace");
  assert.equal(await field.inputValue(), "b");
  await field.fill("x".repeat(800));
  assert.equal((await field.inputValue()).length, 512);
  await press("Control+l");
  assert.equal(await output.innerText(), "");
  await type("cd ../Projects");
  await check("pwd", /Projects/);
  await type("cd ..");
  await type("cd /etc");
  await check("cat hostname", /^local$/);
  await type("cd ~");
  await type("ls");
  await output.getByText("Documents/", { exact: true }).last().click();
  await check("pwd", /^\/home\/guest$/);
  await type("cd Documents");
  await type("ls");
  await output.getByText("skills.txt", { exact: true }).last().click();
  assert.equal(
    await output.locator(".echo").last().textContent(),
    "guest@local:~/Documents$ ls",
  );
  await type("cat skills.txt");
  assert.match(await output.innerText(), /Spring Boot/);
  await type("cd ~/Games");
  await type("ls");
  assert(
    !requests.some((url) => url.includes("vendor/") || url.includes("games/")),
  );
  const game = page.locator("#application input");
  const play = async (value) => {
    await game.fill(value);
    await press("Enter");
  };
  await output.locator(".executable").last().click();
  assert(await field.isVisible());
  await type("./zork");
  await game.waitFor();
  assert.match(await page.locator(".app-output").innerText(), /Release 119/);
  await play("save");
  assert(
    await page.evaluate(() =>
      localStorage
        .getItem("giuseppe.terminal.zork.quetzal")
        ?.startsWith("Rk9S"),
    ),
  );
  await play("look");
  await zoom.click();
  assert(await game.isVisible());
  await zoom.click();
  await press("Escape");
  for (const path of ["./zork", "~/Games/zork", "/home/guest/Games/zork"]) {
    await type(path);
    await play("restore");
    assert.match(
      await page.locator(".app-output div").last().innerText(),
      /Ok\./i,
    );
    await press("Escape");
    await field.waitFor();
  }
  assert(!/restore|look/.test(await output.innerText()));
  await type("zoom");
  assert.equal(await zoom.getAttribute("aria-expanded"), "true");
  await type("clear");
  await page.mouse.move(0, 0);
  await type("help");
  await shot("help");
  await type("zoom");
  assert.equal(await zoom.getAttribute("aria-expanded"), "false");
  await zoom.click();
  await page.mouse.click(4, 4);
  assert.equal(await zoom.getAttribute("aria-expanded"), "false");
  await type("ping localhost");
  await press("Control+c");
  await check("pwd", /Games/);
  await type("ping localhost");
  await output.getByText(/4 transmitted/).waitFor();
  for (const key of [":q", ":wq", ":q!", "Escape", "Control+c"]) {
    await type("vim");
    const app = page.locator("#application input");
    await app.waitFor();
    if (key.startsWith(":")) {
      await app.fill(key);
      await press("Enter");
    } else await press(key);
    await field.waitFor();
  }
  for (const key of ["Escape", "Control+c", "click"]) {
    await type("matrix");
    await page.locator("canvas").waitFor();
    if (key === "click") await page.locator(".app-bar button").click();
    else await press(key);
    assert.equal(await page.locator("canvas").count(), 0);
  }
  await check("pwd", /Games/);
  await type("reboot");
  await press("Space");
  await check("pwd", /^\/home\/guest$/);
  await type("reboot");
  await page.locator(".welcome").waitFor();
  await type("zoom");
  await type("exit");
  assert.equal(await zoom.getAttribute("aria-expanded"), "false");
  assert.equal(
    await page.evaluate(() => document.activeElement.tagName),
    "BODY",
  );
  await field.evaluate((el) => {
    for (let n = 0; n < 400; n++) {
      el.value = "echo " + n;
      el.dispatchEvent(
        new KeyboardEvent("keydown", { key: "Enter", bubbles: true }),
      );
    }
  });
  assert((await output.locator(":scope>div").count()) <= 240);
  await type("theme amber");
  await page.reload();
  assert.equal(
    await page.locator(".screen").getAttribute("data-theme"),
    "amber",
  );
  assert.doesNotMatch(await output.innerText(), /echo/);
  await page.evaluate(() => {
    localStorage.setItem("giuseppe.terminal.theme", "oops");
  });
  await page.reload();
  assert.equal(
    await page.locator(".screen").getAttribute("data-theme"),
    "green",
  );

  let body;
  await page.route("**/games/zork/*.z3", (route) =>
    route.fulfill(
      body
        ? { body, contentType: "application/octet-stream" }
        : { status: 404 },
    ),
  );
  await page.reload();
  await type("cd Games");
  await type("./zork");
  await field.waitFor();
  assert.match(await output.innerText(), /no story installed/);
  assert.match(errors.pop() || "", /404/);
  body = fixture();
  await page.evaluate(() =>
    localStorage.removeItem("giuseppe.terminal.zork.quetzal"),
  );
  await type("./zork");
  await game.waitFor();
  await game.fill("cd /");
  await press("Enter");
  assert(
    await page.evaluate(() =>
      localStorage
        .getItem("giuseppe.terminal.zork.quetzal")
        ?.startsWith("Rk9S"),
    ),
  );
  await game.fill("clear");
  await press("Enter");
  assert(await game.isVisible());
  await press("Escape");
  await check("pwd", /Games/);
  await page.evaluate(() =>
    localStorage.setItem("giuseppe.terminal.zork.quetzal", "invalid"),
  );
  await page.unroute("**/games/zork/*.z3");
  await type("./zork");
  await play("restore");
  assert.match(
    await page.locator(".app-output").innerText(),
    /No compatible save/,
  );
  await press("Escape");
  body = Buffer.alloc(128);
  await page.route("**/games/zork/*.z3", (route) => route.fulfill({ body }));
  await type("./zork");
  await field.waitFor();
  assert.match(await output.innerText(), /unable to read/);
  await page.addInitScript(() =>
    Object.defineProperty(window, "localStorage", {
      get() {
        throw Error("disabled");
      },
    }),
  );
  await page.reload();
  await check("theme white", /white/);
  await check("theme", /white/);
  await page.locator(".actions .secondary").click();
  assert(page.url().endsWith("#projects"));
  await page.locator(".choices a[href='#homelab']").click();
  await press("ArrowLeft");
  assert(page.url().endsWith("#plants"));
  await page.goBack();
  await page.locator("#homelab:visible").waitFor();
  await page.locator(".categories a[href='#education']").click();
  await page.locator(".credentials:visible").waitFor();
  await page.emulateMedia({ media: "print" });
  assert.equal(await page.locator("article:visible").count(), 6);
  assert.equal(await page.locator(".computer:visible").count(), 0);
  await page.emulateMedia({ media: "screen", reducedMotion: "no-preference" });
  await page.goto(base);
  await page.waitForTimeout(1300);
  await page.mouse.move(250, 240);
  assert.notEqual(
    await page.locator(".computer").evaluate((c) => c.style.translate),
    "",
  );
  await zoom.click();
  await page.waitForTimeout(400);
  await measure();
  await press("Escape");
  await page.waitForTimeout(400);
  await measure();
  await type("matrix");
  await page.locator("canvas").waitFor();
  await page.locator(".app-output").click();
  await page.waitForTimeout(200);
  const frame = () => page.locator("canvas").evaluate((c) => c.toDataURL());
  const first = await frame();
  await page.waitForTimeout(200);
  assert.notEqual(await frame(), first);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.waitForTimeout(150);
  const still = await frame();
  await page.waitForTimeout(200);
  assert.equal(await frame(), still);
  await press("Escape");
  const cdp = await page.context().newCDPSession(page);
  const counters = async () => {
    await cdp.send("HeapProfiler.collectGarbage");
    return cdp.send("Memory.getDOMCounters");
  };
  // Avoid Playwright's native fill undo records in the DOM-counter comparison.
  const submit = async (value) => {
    await field.evaluate((el, text) => (el.value = text), value);
    await press("Enter");
  };
  await submit("clear");
  const before = await counters();
  for (let n = 0; n < 12; n++) {
    await submit("matrix");
    await page.locator("canvas").waitFor();
    await press("Escape");
    await submit("vim");
    await page.locator("#application input").waitFor();
    await press("Escape");
    await submit("clear");
  }
  const after = await counters();
  console.log("After repeated app exits", before, after);
  assert(after.jsEventListeners <= before.jsEventListeners + 3);
  assert(after.nodes <= before.nodes + 20);
  await cdp.send("Emulation.setPageScaleFactor", { pageScaleFactor: 1.5 });
  await measure();
  await cdp.send("Emulation.setPageScaleFactor", { pageScaleFactor: 1 });

  const phone = await browser.newPage({
    isMobile: true,
    hasTouch: true,
    viewport: { width: 390, height: 844 },
    reducedMotion: "reduce",
  });
  phone.setDefaultTimeout(4500);
  phone.on("pageerror", (e) => errors.push(e.message));
  await phone.goto(base);
  await phone.locator(".hint").tap();
  assert.equal(
    await phone.evaluate(() => document.activeElement.id),
    "command",
  );
  const mobileInput = phone.locator("#command");
  await mobileInput.fill("cd Documents");
  await phone.keyboard.press("Enter");
  await mobileInput.fill("cat con");
  await phone.keyboard.press("Tab");
  assert.equal(await mobileInput.inputValue(), "cat contact.txt ");
  await phone.keyboard.press("Enter");
  assert.match(await phone.locator("#output").innerText(), /thecelentanos/);
  await phone.locator("#zoom").tap();
  await phone.locator("#command").tap();
  await phone.setViewportSize({ width: 390, height: 370 });
  await phone.waitForTimeout(100);
  assert(
    await phone
      .locator("#command")
      .evaluate(
        (el) => el.getBoundingClientRect().bottom <= visualViewport.height,
      ),
  );
  await phone.setViewportSize({ width: 844, height: 390 });
  await phone.waitForTimeout(100);
  assert.match(await phone.locator("#prompt").textContent(), /Documents/);
  await phone.locator("#command").fill("~/Games/zork");
  await phone.keyboard.press("Enter");
  await phone.locator("#application input").tap();
  await phone.locator("#application input").fill("look");
  await phone.keyboard.press("Enter");
  assert.match(await phone.locator(".app-output").innerText(), /> look/);
  await phone.locator(".app-bar button").tap();
  assert.match(await phone.locator("#prompt").textContent(), /Documents/);
  await phone.locator("#zoom").tap();
  await phone.close();
  assert.deepEqual(errors, []);
  console.log("Terminal checks passed");
}
(async () => {
  const browser = await chromium.launch({ channel: "chrome", headless: true });
  try {
    await run(browser);
  } finally {
    await browser.close();
  }
})();
