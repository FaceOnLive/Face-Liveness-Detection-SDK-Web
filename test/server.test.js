import test from "node:test";
import assert from "node:assert/strict";
import { createServer } from "../server.js";

async function run(opts, fn) {
  const s = createServer(opts);
  await new Promise(r => s.listen(0, "127.0.0.1", r));
  try { await fn(`http://127.0.0.1:${s.address().port}`); } finally { s.close(); }
}
const form = () => { const f = new FormData(); f.append("image", new Blob([Buffer.from("x")], { type: "image/jpeg" }), "a.jpg"); return f; };

test("proxies to the hub with the key and returns only decision and score", async () => {
  let seen;
  const fetchImpl = async (url, init) => { seen = { url, auth: init.headers.authorization, ct: init.headers["content-type"] };
    return new Response(JSON.stringify({ decision: "live", score: 0.97, secret: "x", faces: [] }), { status: 200 }); };
  await run({ hubUrl: "http://hub", apiKey: "k1", fetchImpl }, async base => {
    const r = await fetch(base + "/api/liveness", { method: "POST", body: form() });
    assert.equal(r.status, 200);
    assert.deepEqual(await r.json(), { decision: "live", score: 0.97 });
    assert.equal(seen.url, "http://hub/api/v1/face/liveness");
    assert.equal(seen.auth, "Bearer k1");
    assert.match(seen.ct, /^multipart\/form-data/);
  });
});

test("the key never reaches the browser", async () => {
  const fetchImpl = async () => new Response(JSON.stringify({ decision: "spoof", score: 0.1 }), { status: 200 });
  await run({ apiKey: "topsecret", fetchImpl }, async base => {
    const r = await fetch(base + "/api/liveness", { method: "POST", body: form() });
    assert.ok(!(await r.text()).includes("topsecret"));
    assert.ok(!(await (await fetch(base + "/app.js")).text()).includes("topsecret"));
  });
});

test("hub errors become clean errors", async () => {
  const fetchImpl = async () => new Response(JSON.stringify({ error: { code: "invalid_image", message: "bad" } }), { status: 422 });
  await run({ fetchImpl }, async base => {
    const r = await fetch(base + "/api/liveness", { method: "POST", body: form() });
    assert.equal(r.status, 422);
    assert.equal((await r.json()).error, "invalid_image");
  });
  const down = async () => { throw new Error("down"); };
  await run({ fetchImpl: down }, async base => {
    assert.equal((await fetch(base + "/api/liveness", { method: "POST", body: form() })).status, 502);
  });
});

test("rejects non-multipart, serves the page, blocks path tricks", async () => {
  await run({}, async base => {
    assert.equal((await fetch(base + "/api/liveness", { method: "POST", body: "x" })).status, 400);
    const page = await fetch(base + "/");
    assert.equal(page.status, 200);
    assert.match(await page.text(), /<title>Face liveness detection demo<\/title>/);
    assert.match((await fetch(base + "/app.js")).headers.get("content-type"), /javascript/);
    assert.equal((await fetch(base + "/..%2Fserver.js")).status, 404);
    assert.equal((await fetch(base + "/package.json")).status, 404);
  });
});
