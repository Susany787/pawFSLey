import { copyFile, lstat, mkdir, readFile, readdir, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../", import.meta.url));
const dist = path.resolve(root, "dist");
const maxAssetBytes = 25 * 1024 * 1024;
const extensions = {
  css: new Set([".css"]),
  js: new Set([".js"]),
  assets: new Set([".jpg", ".jpeg", ".png", ".mp4", ".svg", ".webm", ".gif", ".webp"]),
};

async function collect(directory, allowedExtensions, files) {
  const stat = await lstat(path.join(root, directory));
  if (!stat.isDirectory() || stat.isSymbolicLink()) throw new Error(`Invalid asset directory: ${directory}`);

  for (const entry of await readdir(path.join(root, directory), { withFileTypes: true })) {
    if (entry.name.startsWith(".")) continue;
    const relative = path.join(directory, entry.name);
    if (entry.isDirectory()) {
      await collect(relative, allowedExtensions, files);
    } else if (entry.isFile() && allowedExtensions.has(path.extname(entry.name).toLowerCase())) {
      files.push(relative);
    } else {
      throw new Error(`Unexpected public input: ${relative}`);
    }
  }
}

export async function packageStatic({ production = false } = {}) {
  const outputName = production ? "cloudflare-production" : "cloudflare";
  const output = path.join(dist, outputName);
  const files = ["index.html", "favicon.ico", "_headers"];
  await Promise.all(Object.entries(extensions).map(([directory, allowed]) => collect(directory, allowed, files)));
  const publicFiles = production ? files.filter((file) => file.replaceAll(path.sep, "/") !== "js/pages/cloudDemo.js") : files;
  if (publicFiles.length > 20_000) throw new Error("Public package exceeds the Workers Free asset count limit");

  let bytes = 0;
  for (const relative of publicFiles) {
    const stat = await lstat(path.join(root, relative));
    if (!stat.isFile() || stat.size > maxAssetBytes) throw new Error(`Invalid public file: ${relative}`);
    bytes += stat.size;
  }

  const html = await readFile(path.join(root, "index.html"), "utf8");
  if (!html.includes("<head>") || /<base\b/i.test(html)) throw new Error("Cannot set the Cloudflare document base");
  const packagedHtml = html.replace("<head>", '<head>\n    <base href="/" />');

  await mkdir(dist, { recursive: true });
  const distStat = await lstat(dist);
  if (!distStat.isDirectory() || distStat.isSymbolicLink() || path.dirname(output) !== dist) {
    throw new Error("Invalid Cloudflare output directory");
  }
  const outputStat = await lstat(output).catch((error) => {
    if (error.code !== "ENOENT") throw error;
  });
  if (outputStat && (!outputStat.isDirectory() || outputStat.isSymbolicLink())) {
    throw new Error("Invalid Cloudflare package directory");
  }
  await rm(output, { recursive: true, force: true });
  await mkdir(output);
  try {
    for (const relative of publicFiles) {
      const destination = path.join(output, relative);
      await mkdir(path.dirname(destination), { recursive: true });
      if (relative === "index.html") {
        await writeFile(destination, packagedHtml);
      } else if (production && relative.replaceAll(path.sep, "/") === "js/core/production-marker.js") {
        await writeFile(destination, "export const productionBuild = true;\n");
      } else if (production && relative.replaceAll(path.sep, "/") === "js/entry.js") {
        await writeFile(destination, 'import "./main.js";\n');
      } else {
        await copyFile(path.join(root, relative), destination);
      }
    }
  } catch (error) {
    await rm(output, { recursive: true, force: true });
    throw error;
  }
  bytes += Buffer.byteLength(packagedHtml) - Buffer.byteLength(html);
  console.log(`Packaged ${publicFiles.length} inputs (${bytes} bytes) in dist/${outputName}.`);
  return { output, files: publicFiles, bytes };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  if (args.some((arg) => arg !== "--production") || args.filter((arg) => arg === "--production").length > 1) {
    throw new Error("Supported option: --production");
  }
  await packageStatic({ production: args.includes("--production") });
}
