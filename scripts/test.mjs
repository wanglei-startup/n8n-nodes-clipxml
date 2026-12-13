import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);

test("compiled n8n ClipXml node, credentials, codex & SVG icons are valid", () => {
  assert.ok(existsSync("dist/nodes/ClipXml/ClipXml.node.js"), "missing compiled node JS");
  assert.ok(existsSync("dist/nodes/ClipXml/ClipXml.node.json"), "missing codex JSON");
  assert.ok(existsSync("dist/nodes/ClipXml/clipxml.svg"), "missing node SVG icon");
  assert.ok(existsSync("dist/credentials/ClipXmlApi.credentials.js"), "missing compiled credentials JS");
  assert.ok(existsSync("dist/credentials/clipxml.svg"), "missing credentials SVG icon");

  const { ClipXml } = require("../dist/nodes/ClipXml/ClipXml.node.js");
  const { ClipXmlApi } = require("../dist/credentials/ClipXmlApi.credentials.js");

  const node = new ClipXml();
  assert.equal(node.description.name, "clipXml");
  assert.equal(node.description.usableAsTool, true);

  const fpsProp = node.description.properties.find((p) => p.name === "fps");
  const fpsValues = fpsProp.options.map((o) => o.value);
  assert.deepEqual(fpsValues, ["23.976", "24", "25", "29.97df", "29.97", "30", "50", "59.94df", "59.94", "60"]);

  const creds = new ClipXmlApi();
  assert.equal(creds.name, "clipXmlApi");
  assert.ok(creds.icon, "missing credential icon");
  assert.equal(creds.test.request.url, "/api/v1/me");

  const codex = JSON.parse(readFileSync("dist/nodes/ClipXml/ClipXml.node.json", "utf8"));
  assert.equal(codex.node, "n8n-nodes-clipxml.clipXml");
  assert.ok(codex.categories.includes("Marketing & Content"));
});
