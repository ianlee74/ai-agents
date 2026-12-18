// Renders build/icon.svg to build/icon.png (1024 px), which electron-builder turns into each
// platform's icon. Run `npm run icon` after changing the SVG, and commit both files.
import { Resvg } from "@resvg/resvg-js";
import fs from "node:fs";
import path from "node:path";

const dir = path.join(import.meta.dirname, "..", "build");
const svg = fs.readFileSync(path.join(dir, "icon.svg"), "utf8");
const png = new Resvg(svg, { fitTo: { mode: "width", value: 1024 } }).render().asPng();
fs.writeFileSync(path.join(dir, "icon.png"), png);
console.log("Wrote build/icon.png");
