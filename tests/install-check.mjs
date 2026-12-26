import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { setTimeout as wait } from "node:timers/promises";
const server = spawn(process.execPath, ["server.mjs"], {
  env: { ...process.env, PORT: "38742" },
  windowsHide: true,
});
server.stderr.pipe(process.stderr);
const browser = spawn(
  "C:/Program Files/Google/Chrome/Application/chrome.exe",
  [
    "--headless",
    "--no-first-run",
    "--remote-debugging-pipe",
    "--user-data-dir=" + mkdtempSync(join(tmpdir(), "pp-test-")),
  ],
  { windowsHide: true, stdio: ["ignore", "ignore", "ignore", "pipe", "pipe"] },
);
let id = 0,
  sessionId,
  buffer = "",
  callbacks = new Map();
browser.stdio[4].setEncoding("utf8").on("data", (chunk) => {
  buffer += chunk;
  while (buffer.includes("\0")) {
    const i = buffer.indexOf("\0"),
      m = JSON.parse(buffer.slice(0, i));
    buffer = buffer.slice(i + 1);
    if (m.method === "Runtime.exceptionThrown")
      console.log(m.params.exceptionDetails.exception.description);
    if (m.id) callbacks.get(m.id)(m.result ?? m.error);
  }
});
const send = (method, params = {}) =>
  new Promise((resolve) => {
    callbacks.set(++id, resolve);
    browser.stdio[3].write(
      JSON.stringify({ id, method, params, sessionId }) + "\0",
    );
  });
const evaluate = async (expression) =>
  (await send("Runtime.evaluate", { expression, returnByValue: true })).result
    ?.value;
const timeout = setTimeout(() => {
  browser.kill();
  server.kill();
  process.exit(1);
}, 25000);
try {
  const { targetId } = await send("Target.createTarget", {
    url: "about:blank",
  });
  sessionId = (await send("Target.attachToTarget", { targetId, flatten: true }))
    .sessionId;
  await send("Runtime.enable");
  await send("Page.enable");
  for (const width of [1920, 390]) {
    await send("Emulation.setDeviceMetricsOverride", {
      width,
      height: 900,
      deviceScaleFactor: 1,
      mobile: width === 390,
    });
    await send("Page.navigate", { url: "http://localhost:38742/#SignIn" });
    await wait(1300);
    console.log(
      width,
      await evaluate(
        `[document.title,...['.loginLayout section>a','h1','#google'].map(s=>document.querySelector(s)?.getBoundingClientRect().left),document.body.scrollWidth]`,
      ),
    );
    assert.deepEqual(
      (await send("Page.getInstallabilityErrors")).installabilityErrors,
      [],
    );
    await evaluate(
      "location.hash='" + (width === 390 ? "Menu" : "SettingsProfile") + "'",
    );
    await wait(450);
    console.log(
      await evaluate(
        `[document.title,document.querySelector('.installAction')?.innerText,document.querySelector('.installAction')?.offsetWidth,document.body.scrollWidth]`,
      ),
    );

    assert.ok(
      await evaluate("document.querySelector('.installAction')?.offsetWidth"),
    );
    await evaluate(
      'window.dispatchEvent(Object.assign(new Event("beforeinstallprompt"),{prompt(){window.promptShown=true},userChoice:Promise.resolve({outcome:"dismissed"})}));document.querySelector(".installAction").click()',
    );
    assert.equal(await evaluate("window.promptShown"), true);
    const {identifier} = await send("Page.addScriptToEvaluateOnNewDocument", {
      source: `const nativeMedia = window.matchMedia.bind(window);
        window.matchMedia = q => q === "(display-mode: standalone)" ? {matches:true} : nativeMedia(q);`,
    });
    await send("Page.reload");
    await wait(1200);
    assert.ok(
      await evaluate(
        "matchMedia('(display-mode: standalone)').matches && !!document.querySelector('.page') && !document.querySelector('.installAction')",
      ),
    );
    await send("Page.removeScriptToEvaluateOnNewDocument", {identifier});
    await send("Page.navigate", {url: "about:blank"});
    await wait(150);
    console.log(
      width,
      "installability, simulated prompt and standalone mode passed",
    );
  }
} finally {
  clearTimeout(timeout);
  browser.kill();
  server.kill();
}
