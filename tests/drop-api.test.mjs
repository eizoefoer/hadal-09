import assert from "node:assert/strict";
import test from "node:test";

async function fetchDrop() {
  const workerUrl = new URL("../dist/server/index.js", import.meta.url);
  workerUrl.searchParams.set("drop-api-test", `${process.pid}-${Date.now()}`);
  const { default: worker } = await import(workerUrl.href);

  return worker.fetch(
    new Request("http://localhost/api/drop", {
      headers: { accept: "application/json" },
    }),
    {
      ASSETS: {
        fetch: async () => new Response("Not found", { status: 404 }),
      },
    },
    {
      waitUntil() {},
      passThroughOnException() {},
    },
  );
}

test("GET /api/drop exposes the launch product contract", async () => {
  const response = await fetchDrop();

  assert.equal(response.status, 200);
  assert.match(response.headers.get("content-type") ?? "", /^application\/json\b/i);
  assert.equal(
    response.headers.get("cache-control"),
    "public, max-age=300, stale-while-revalidate=3600",
  );

  const body = await response.json();
  assert.deepEqual(body, {
    drop: {
      id: "drop-01",
      label: "DROP 01",
      season: "2026",
      products: [
        {
          slug: "volt-runner-night-shift",
          name: "VOLT RUNNER — NIGHT SHIFT",
          editionSize: 90,
          price: { amount: 290, currency: "AUD" },
          description:
            "Layered technical mesh. Sculpted city sole. Acid signal detailing.",
          status: "live",
        },
      ],
    },
  });
});
