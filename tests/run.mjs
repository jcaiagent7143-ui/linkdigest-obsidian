// node tests/run.mjs: bundles each test with the app's own module replaced by tests/app.ts, and runs them under node.
import { spawnSync } from "node:child_process";
import { mkdtempSync, readdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import esbuild from "esbuild";

const here = fileURLToPath(new URL(".", import.meta.url));
const out = mkdtempSync(join(tmpdir(), "linkdigest-tests-"));
await esbuild.build({
  entryPoints: readdirSync(here).filter((f) => f.endsWith(".test.ts")).map((f) => join(here, f)),
  bundle: true,
  format: "esm",
  platform: "node",
  outdir: out,
  outExtension: { ".js": ".mjs" },
  alias: { obsidian: join(here, "app.ts") },
  define: { __SITE__: JSON.stringify("https://linkdigest.dev") },
  logLevel: "warning",
});
const run = spawnSync(process.execPath, ["--test", ...readdirSync(out).map((f) => join(out, f))], { stdio: "inherit" });
rmSync(out, { recursive: true });
process.exit(run.status ?? 1);
