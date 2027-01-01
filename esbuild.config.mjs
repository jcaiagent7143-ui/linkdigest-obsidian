import esbuild from "esbuild";

const production = process.argv[2] === "production";

/** One readable file: nothing is minified, so that anybody can compare it with src/. */
const options = {
  banner: { js: "/* LinkDigest for Obsidian, built from https://github.com/jcaiagent7143-ui/linkdigest-obsidian */" },
  entryPoints: ["src/main.ts"],
  bundle: true,
  external: ["obsidian"],
  format: "cjs",
  platform: "browser",
  target: "es2018",
  define: { __SITE__: JSON.stringify("https://linkdigest.dev") },
  logLevel: "info",
  sourcemap: production ? false : "inline",
  treeShaking: true,
  outfile: "main.js",
};

if (production) await esbuild.build(options);
else await (await esbuild.context(options)).watch();
