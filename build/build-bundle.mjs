import { build } from "esbuild";
import { mkdir, readFile, readdir, stat, unlink, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import path from "node:path";
import { library, promptOptions } from "@openuidev/intelligent-ui-library";

const root = path.resolve(import.meta.dirname, "..");
const skillDir = path.join(root, "skills", "openui-intelligent-ui");
const assetsPath = path.join(root, "build/.generated-assets.js");
const pkg = JSON.parse(await readFile(path.join(root, "package.json"), "utf8"));

await mkdir(skillDir, { recursive: true });

const require = createRequire(path.join(root, "package.json"));
const katexCssSource = require.resolve("katex/dist/katex.min.css");
const katexFontsDir = path.join(path.dirname(katexCssSource), "fonts");
const fontFiles = (await readdir(katexFontsDir)).filter((file) => file.endsWith(".woff2"));
const fontData = new Map(
  await Promise.all(
    fontFiles.map(async (file) => [
      file,
      `data:font/woff2;base64,${(await readFile(path.join(katexFontsDir, file))).toString("base64")}`,
    ]),
  ),
);

let katexCss = await readFile(katexCssSource, "utf8");
katexCss = katexCss.replace(
  /url\((?:["']?)fonts\/([^"')]+\.woff2)(?:["']?)\)/g,
  (match, file) => (fontData.has(file) ? `url(${fontData.get(file)})` : match),
);
katexCss = katexCss.replace(
  /,\s*url\((?:["']?)fonts\/[^"')]+\.(?:woff|ttf)(?:["']?)\)\s*format\((["'])(?:woff|truetype)\1\)/g,
  "",
);

const prompt = library.prompt(promptOptions);
await writeFile(
  assetsPath,
  `export const katexCss = ${JSON.stringify(katexCss)};\nexport const promptText = ${JSON.stringify(prompt)};\n`,
  "utf8",
);

try {
  await build({
    entryPoints: [path.join(root, "build/entry.js")],
    outfile: path.join(skillDir, "openui-renderer.js"),
    bundle: true,
    format: "iife",
    platform: "browser",
    target: ["es2020"],
    minify: true,
    charset: "utf8",
    legalComments: "none",
    define: {
      "process.env.NODE_ENV": '"production"',
      __OPENUI_BUNDLE_VERSION__: JSON.stringify(pkg.version),
    },
    loader: {
      ".css": "empty",
    },
  });
} finally {
  await unlink(assetsPath).catch(() => {});
}

const bundle = await stat(path.join(skillDir, "openui-renderer.js"));
console.log(`built ${path.join(skillDir, "openui-renderer.js")} (${(bundle.size / 1024).toFixed(0)} KiB)`);
