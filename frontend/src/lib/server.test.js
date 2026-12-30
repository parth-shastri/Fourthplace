import assert from "node:assert/strict";
import { beforeEach, mock, test } from "node:test";

const html = (status) =>
  new Response("<h1>Error</h1>", {
    status,
    headers: { "content-type": "text/html" },
  });
const json = (status, body = {}) => Response.json(body, { status });

// The notice library needs these browser functions.
globalThis.requestAnimationFrame = (run) => setImmediate(run);
globalThis.cancelAnimationFrame = (id) => clearImmediate(id);

let calls;
let answer;
let server;
let copy = 0;

beforeEach(async () => {
  mock.timers.reset();
  mock.timers.enable({ apis: ["setTimeout", "Date"], now: 1_800_000_000_000 });
  calls = [];
  globalThis.fetch = async (url, { method = "GET" } = {}) => {
    calls.push(`${method} ${url}`);
    return answer(url, method);
  };
  // A new copy of the module starts with no memory of earlier answers.
  server = await import(`./server.js?copy=${(copy += 1)}`);
});

/** Move the clock until the request settles. */
async function settle(promise) {
  let done = false;
  promise.finally(() => (done = true)).catch(() => {});
  for (let step = 0; step < 100 && !done; step += 1) {
    await new Promise((resolve) => setImmediate(resolve));
    if (!done) mock.timers.tick(2500);
  }
  return promise;
}

test("a read waits for the server and is then sent again", async () => {
  const wakesAt = Date.now() + 30_000;
  answer = () => (Date.now() < wakesAt ? html(502) : json(200, { ok: true }));
  const response = await settle(server.serverFetch("/api/menu"));
  assert.deepEqual(await response.json(), { ok: true });
  assert.equal(calls.filter((call) => call === "GET /api/menu").length, 2);
});

test("reads at the same time share one wait", async () => {
  const wakesAt = Date.now() + 5000;
  answer = () => (Date.now() < wakesAt ? html(502) : json(200));
  await settle(
    Promise.all([server.serverFetch("/api/a"), server.serverFetch("/api/b")]),
  );
  assert.equal(calls.filter((call) => call.includes("health")).length, 3);
});

test("a change is sent once, after the server starts", async () => {
  const wakesAt = Date.now() + 30_000;
  answer = () => (Date.now() < wakesAt ? html(502) : json(200));
  await settle(server.serverFetch("/api/purchase", { method: "POST" }));
  assert.equal(calls.filter((call) => call.startsWith("POST")).length, 1);
  assert.equal(calls.at(-1), "POST /api/purchase");
});

test("a change is never repeated after a host error", async () => {
  answer = (url, method) => (method === "POST" ? html(504) : json(200));
  const response = await settle(
    server.serverFetch("/api/purchase", { method: "POST" }),
  );
  assert.equal(response.status, 504);
  assert.equal(calls.filter((call) => call.startsWith("POST")).length, 1);
});

test("a change is not sent if the server never starts", async () => {
  answer = () => html(502);
  const response = await settle(
    server.serverFetch("/api/purchase", { method: "POST" }),
  );
  assert.ok(server.isAsleep(response));
  assert.equal(calls.filter((call) => call.startsWith("POST")).length, 0);
});

test("a server in use gets no extra requests", async () => {
  answer = () => json(200);
  await server.serverFetch("/api/menu");
  await server.serverFetch("/api/purchase", { method: "POST" });
  assert.deepEqual(calls, ["GET /api/menu", "POST /api/purchase"]);
});

test("an error from the app itself is returned at once", async () => {
  answer = () => json(503, { detail: "Programme is not initialized" });
  const response = await server.serverFetch("/api/menu");
  assert.equal(response.status, 503);
  assert.equal(calls.length, 1);
});
