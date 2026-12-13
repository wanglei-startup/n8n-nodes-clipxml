import { copyFileSync, mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";

const files = [
  ["nodes/ClipXml/clipxml.svg", "dist/nodes/ClipXml/clipxml.svg"],
  ["nodes/ClipXml/ClipXml.node.json", "dist/nodes/ClipXml/ClipXml.node.json"],
];

for (const [src, dest] of files) {
  const to = resolve(dest);
  mkdirSync(dirname(to), { recursive: true });
  copyFileSync(resolve(src), to);
}
console.log(`Copied ${files.length} n8n node assets into dist/`);
