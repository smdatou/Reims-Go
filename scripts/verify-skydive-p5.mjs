// Read-only consistency checks for the personal P5 baseline. No runtime selection.
import { createHash } from "node:crypto";
import { createReadStream } from "node:fs";
import { readFile, stat } from "node:fs/promises";
import { execFileSync } from "node:child_process";
import { join, resolve } from "node:path";
import { parseArgs } from "node:util";

const id = "85d71eb-p5";
const upstream = "85d71eb0220e3e71d7670c792057a36fe324b54c";
const tree = "741174e920033577926e9841f87d11920171a9e1";
const manifestHash = "ea15a74dc411544064d99c8ceea7cacb14e905899b3a02d17a5cbce49ccc873f";
const files = {
  "reims-runtime-win-x64-85d71eb-p5.tar.zst": "8bd203979a90aa5d005061831a4810ed874364f20443f65e093c9bb42d44b9ef",
  "reims-runtime-src-85d71eb-p5.tar.zst": "aee8654ee128233f07b1f9f8add8b85b5f854146993147e8b88311df7ebefe23",
};

async function verify(path, expected) {
  if (!(await stat(path)).isFile()) throw new Error("Expected file " + path);
  const hash = createHash("sha256");
  for await (const part of createReadStream(path)) hash.update(part);
  if (hash.digest("hex") !== expected) throw new Error("SHA-256 mismatch for " + path);
}

async function verifyRuntime(dir) {
  const path = join(dir, "manifest.json");
  const raw = await readFile(path);
  if (createHash("sha256").update(raw).digest("hex") !== manifestHash) {
    throw new Error("Expected the original P5 manifest at " + path);
  }
  const manifest = JSON.parse(raw);
  const payload = Object.entries(manifest.sha256);
  if (manifest.commit !== id || manifest.full_commit !== upstream || payload.length + 1 !== manifest.file_count) {
    throw new Error("Unexpected runtime identity or payload count");
  }
  for (const [name, digest] of payload) await verify(join(dir, name), digest);
  console.log("OK installed P5 manifest and %d files", payload.length);
}

function verifyRepo(dir) {
  const git = (...args) => execFileSync("git", ["-C", dir, ...args], { encoding: "utf8" }).trim();
  if (git("rev-parse", "HEAD^{tree}") !== tree) throw new Error("Runtime Git tree differs from the P5 baseline");
  if (git("status", "--porcelain", "--untracked-files=no")) throw new Error("Tracked runtime files have local changes");
  console.log("OK P5 runtime source tree " + tree);
}

async function main() {
  const { values } = parseArgs({ options: {
    archives: { type: "string" }, installed: { type: "string" }, repo: { type: "string" },
    help: { type: "boolean", short: "h" },
  } });
  if (values.help || (!values.archives && !values.installed && !values.repo)) {
    console.log("node scripts/verify-skydive-p5.mjs [--archives <P5 folder>] [--installed <runtime folder>] [--repo <vgpu checkout>]");
    if (!values.help) process.exitCode = 2;
    return;
  }
  if (values.archives) {
    for (const [name, hash] of Object.entries(files)) await verify(resolve(values.archives, name), hash);
    console.log("OK original P5 runtime and source archives");
  }
  if (values.installed) await verifyRuntime(resolve(values.installed));
  if (values.repo) verifyRepo(resolve(values.repo));
}

main().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
