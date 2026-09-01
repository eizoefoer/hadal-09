import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const root = new URL("../", import.meta.url);

async function source(relativePath) {
  return readFile(new URL(relativePath, root), "utf8");
}

async function renderRoot() {
  const workerUrl = new URL("dist/server/index.js", root);
  workerUrl.searchParams.set("acceptance", `${process.pid}-${Date.now()}`);
  const { default: worker } = await import(workerUrl.href);

  return worker.fetch(
    new Request("http://localhost/", { headers: { accept: "text/html" } }),
    { ASSETS: { fetch: async () => new Response("Not found", { status: 404 }) } },
    { waitUntil() {}, passThroughOnException() {} },
  );
}

test("root route production render contains the complete BLOCK09 experience", async () => {
  const response = await renderRoot();
  assert.equal(response.status, 200);
  assert.match(response.headers.get("content-type") ?? "", /^text\/html\b/i);

  const html = await response.text();
  assert.match(html, /<title>BLOCK09 — Own the Concrete<\/title>/i);
  assert.match(html, /OWN THE/);
  assert.match(html, /CONCRETE\./);
  assert.match(html, /VOLT/);
  assert.match(html, /RUNNER/);
  assert.match(html, /NIGHT SHIFT/);
  assert.match(html, /WE (?:DON’T|DON&#x27;T|DON'T) FOLLOW/);
  assert.match(html, /SIGNAL@BLOCK09\.STUDIO/);
  assert.match(html, /Interactive 3D Volt Runner sneaker/);
  assert.match(html, /DRAG \/ SWIPE \/ ARROW KEYS TO ROTATE/);
});

test("3D scene supports pointer drag, touch gestures, keyboard, and cleanup", async () => {
  const page = await source("app/page.tsx");

  assert.match(page, /new THREE\.WebGLRenderer/);
  assert.match(page, /pointerdown/);
  assert.match(page, /pointermove/);
  assert.match(page, /pointerup/);
  assert.match(page, /setPointerCapture/);
  assert.match(page, /ArrowLeft/);
  assert.match(page, /ArrowRight/);
  assert.match(page, /ArrowUp/);
  assert.match(page, /ArrowDown/);
  assert.match(page, /tabIndex=\{0\}/);
  assert.match(page, /cancelAnimationFrame/);
  assert.match(page, /renderer\.dispose\(\)/);
  assert.match(page, /removeEventListener\("pointerdown"/);
  assert.match(page, /removeEventListener\("keydown"/);
});

test("WebGL failure and reduced motion retain a visible static fallback", async () => {
  const [page, css] = await Promise.all([
    source("app/page.tsx"),
    source("app/globals.css"),
  ]);

  assert.match(page, /matchMedia\("\(prefers-reduced-motion: reduce\)"\)\.matches/);
  assert.match(page, /catch\{node\.dataset\.fallback="true";return\}/);
  assert.match(page, /className="shoe-fallback">VOLT/);
  assert.match(css, /@media\(prefers-reduced-motion:reduce\)/);
  assert.match(css, /\.shoe-stage canvas\{display:none\}/);
  assert.match(css, /\.shoe-fallback\{display:grid\}/);
  assert.match(css, /touch-action:none/);
});

test("responsive contract covers 360px, 768px, and 1440px layouts", async () => {
  const css = await source("app/globals.css");

  // 360px: the document remains wider than its 320px floor and uses the mobile rule set.
  assert.match(css, /min-width:320px/);
  assert.match(css, /@media\(max-width:768px\)/);
  assert.match(css, /\.menu\{display:block\}/);
  assert.match(css, /nav\.open\{display:flex\}/);
  assert.match(css, /\.drop\{grid-template-columns:1fr;padding:18vw 6vw\}/);

  // 768px is intentionally included in the mobile breakpoint.
  assert.match(css, /@media\(max-width:768px\).*\.shoe-stage\{top:29%;right:-22%;width:140vw;height:48vh\}/);

  // 1440px receives the unscoped desktop layout.
  assert.match(css, /\.drop\{display:grid;grid-template-columns:1fr 1fr/);
  assert.match(css, /footer\{display:grid;grid-template-columns:repeat\(3,1fr\)/);
  assert.match(css, /font:900 clamp\(4\.5rem,12vw,11rem\)/);
});

test("mobile navigation exposes its expanded state accessibly", async () => {
  const page = await source("app/page.tsx");
  assert.match(page, /const\[menu,setMenu\]=useState\(false\)/);
  assert.match(page, /aria-expanded=\{menu\}/);
  assert.match(page, /onClick=\{\(\)=>setMenu\(!menu\)\}/);
  assert.match(page, /className=\{menu\?"open":""\}/);
});
