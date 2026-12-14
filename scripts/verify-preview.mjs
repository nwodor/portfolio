// Run with "node scripts/verify-preview.mjs" while the local Next.js server is running.
import assert from "node:assert/strict";
import { JSDOM } from "jsdom";

const origin = `http://127.0.0.1:${process.env.PORT || 3000}`;
const pages = new Map([
  ["/preview", "Success Nwodor-Joseph"],
  ["/preview/projects", "Projects"],
  ["/preview/research", "Research"],
  ["/preview/certificates", "Certificates"],
]);

// Check the HTML a visitor receives before JavaScript takes over navigation.
for (const [path, heading] of pages) {
  const response = await fetch(origin + path, { redirect: "error" });
  assert.equal(response.status, 200, path);
  const document = new JSDOM(await response.text()).window.document;
  assert.equal(document.querySelector("main h1")?.textContent, heading, path);
  assert.match(document.querySelector('meta[name="robots"]')?.content ?? "", /noindex/);
  const dock = document.querySelector('nav[aria-label="Portfolio sections"]');
  assert.ok(dock, path);
  const links = Array.from(dock.querySelectorAll("a"));
  assert.deepEqual(links.map((link) => link.getAttribute("href")), [...pages.keys()]);
  for (const link of links) {
    assert.ok(link.getAttribute("aria-label")?.trim(), "Dock link needs an accessible name");
    assert.ok(link.querySelector("svg"), "Dock link needs an icon");
    assert.equal(link.textContent.trim(), "", "Dock should show icons only");
  }
  const active = links.filter((link) => link.getAttribute("aria-current") === "page");
  assert.deepEqual(active.map((link) => link.getAttribute("href")), [path]);

  if (path === "/preview") {
    assert.ok(document.querySelector('footer a[href="https://x.com/nwodor"]'));
    assert.ok(document.querySelector('footer a[href="https://github.com/nwodor"]'));
  }
  console.log(`Passed ${path}`);
}
