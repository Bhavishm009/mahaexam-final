import { createHash } from "node:crypto";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";

export function fileHash(file) {
  return createHash("sha256").update(readFileSync(file)).digest("hex");
}

export function mobileSourceHash(root) {
  const hash = createHash("sha256");
  const addFile = (name) => {
    const data = readFileSync(path.join(root, name));
    const content = /\.(tsx?|jsx?|json|svg|mjs)$/.test(name)
      ? data
          .toString("utf8")
          .replace(/^\uFEFF/, "")
          .replace(/\r\n/g, "\n")
      : data;
    hash
      .update(name + "\0")
      .update(content)
      .update("\0");
  };
  const visit = (relative) => {
    const absolute = path.join(root, relative);
    if (!existsSync(absolute)) return;
    const entries = readdirSync(absolute, { withFileTypes: true }).sort((a, b) =>
      a.name < b.name ? -1 : a.name > b.name ? 1 : 0,
    );
    for (const entry of entries) {
      const name = relative + "/" + entry.name;
      if (entry.isDirectory()) visit(name);
      else if (entry.isFile()) addFile(name);
    }
  };
  for (const dir of ["apps/mobile/src", "apps/mobile/assets", "packages/shared/src"]) visit(dir);
  for (const file of [
    "apps/mobile/App.tsx",
    "apps/mobile/index.ts",
    "apps/mobile/app.json",
    "apps/mobile/package.json",
  ])
    addFile(file);
  return hash.digest("hex");
}
