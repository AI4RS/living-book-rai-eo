// Generate the PNG and ICO favicons from public/favicon.svg.
// Run with `npm run icons` after changing the SVG, and commit the results.
//   public/favicon.ico           16 and 32 px (PNG images inside an ICO)
//   public/apple-touch-icon.png  180 px, no transparency
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { Resvg } from "@resvg/resvg-js";

const pub = (name) => fileURLToPath(new URL(`../public/${name}`, import.meta.url));
const svg = readFileSync(pub("favicon.svg"), "utf8");

const png = (size) =>
  new Resvg(svg, { fitTo: { mode: "width", value: size }, background: "#2A4A9C" }).render().asPng();

// ICO container holding PNG images (supported by every current browser).
function ico(images) {
  const header = Buffer.alloc(6);
  header.writeUInt16LE(0, 0); // reserved
  header.writeUInt16LE(1, 2); // type: icon
  header.writeUInt16LE(images.length, 4);
  let offset = 6 + 16 * images.length;
  const entries = images.map(({ size, data }) => {
    const entry = Buffer.alloc(16);
    entry.writeUInt8(size % 256, 0); // width (0 means 256)
    entry.writeUInt8(size % 256, 1); // height
    entry.writeUInt16LE(1, 4); // color planes
    entry.writeUInt16LE(32, 6); // bits per pixel
    entry.writeUInt32LE(data.length, 8);
    entry.writeUInt32LE(offset, 12);
    offset += data.length;
    return entry;
  });
  return Buffer.concat([header, ...entries, ...images.map(({ data }) => data)]);
}

writeFileSync(pub("favicon.ico"), ico([16, 32].map((size) => ({ size, data: png(size) }))));
writeFileSync(pub("apple-touch-icon.png"), png(180));
console.log("Wrote public/favicon.ico (16, 32) and public/apple-touch-icon.png (180).");
