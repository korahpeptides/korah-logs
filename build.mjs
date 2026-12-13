// Builds the two deploy files from the readable source in src/.
//
//   node build.mjs            -> dist/personal/index.html and dist/community/index.html
//
// What it does:
//   - puts the styles and scripts from src/css and src/js into src/page.html
//   - bundles third-party libraries marked <!-- @lib:NAME --> (the label QR library), so the page works offline
//   - writes sw.js next to each page (the offline copy, from src/sw.js)
//   - scrambles (minifies) them, keeping the /*! © Korah Peptides */ notices
//   - sets COMMUNITY to false (personal) or true (community); code behind the other value is dropped
//   - keeps <!-- @personal -->…<!-- @end --> only in the personal file,
//     and <!-- @community -->…<!-- @end --> only in the community file
//   - stamps the build number, date and note from version.json
//
// Cloudflare runs this on every push (see README.md), so nobody uploads files by hand.
import { readFileSync, writeFileSync, mkdirSync, existsSync, readdirSync, statSync } from "node:fs";
import { transformSync } from "esbuild";

const root = new URL(".", import.meta.url).pathname;
const read = (p) => readFileSync(root + p, "utf8");
const ver = JSON.parse(read("version.json"));

// Code is kept in small pieces (b93) so AI tools with a small save limit can edit one piece at a time.
// A script marked <!-- @js:app --> is either src/js/app.js or every .js file in src/js/app/, joined in
// file-name order (01-…, 02-…). Joined, the pieces are exactly the old single file.
const pieces = (name) => {
  const dir = `src/js/${name}`;
  if (existsSync(root + dir) && statSync(root + dir).isDirectory())
    return readdirSync(root + dir)
      .filter((f) => f.endsWith(".js"))
      .sort()
      .map((f) => `${dir}/${f}`);
  return [`src/js/${name}.js`];
};
const readJs = (name) => pieces(name).map(read).join("");

// SAFETY LOCK (b93). Cloudflare runs this build before every deploy; if it stops with an error, nothing is
// published and the version already live stays up. It stops when a code file looks damaged — the way an
// AI tool once saved a one-line placeholder over all of app.js (b92) and took both trackers down:
//   - a piece listed in tools/code-guard.json is missing or nearly empty
//   - a script's total size falls below its floor in tools/code-guard.json
//   - a piece contains placeholder text an AI writes in place of real code
//   - a function the app can't run without is gone
// Deliberately removing a lot of code? Lower that script's floor in tools/code-guard.json in the same change.
{
  const guard = JSON.parse(read("tools/code-guard.json"));
  const problems = [];
  const placeholder =
    /RESTORE_IN_PROGRESS|restore failed|\.\.\.\s*\(?\s*(rest|remaining|existing|unchanged|previous|same)\b|\/\/\s*\.\.\.\s*$|(rest|remainder) of (the )?(file|code)/im;
  for (const [name, rule] of Object.entries(guard.scripts)) {
    const list = pieces(name);
    for (const [want, floor] of Object.entries(rule.pieces || {})) {
      if (!list.includes(want)) problems.push(`${want} is missing`);
      else if (read(want).length < floor) problems.push(`${want} shrank to ${read(want).length} bytes, below its floor of ${floor}`);
    }
    let total = 0;
    for (const f of list) {
      if (!existsSync(root + f)) { problems.push(`${f} is missing`); continue; }
      const text = read(f);
      total += text.length;
      if (text.trim().length < guard.minPieceBytes) problems.push(`${f} is nearly empty (${text.length} bytes)`);
      const m = text.match(placeholder);
      if (m) problems.push(`${f} contains placeholder text: "${m[0].trim()}"`);
    }
    if (total < rule.minBytes) problems.push(`${name} is ${total} bytes, below its floor of ${rule.minBytes}`);
  }
  const allCode = Object.keys(guard.scripts).map(readJs).join("\n");
  for (const fn of guard.mustDefine)
    if (!new RegExp(`(^|\\n)(async\\s+)?function\\s+${fn}\\s*\\(`).test(allCode)) problems.push(`function ${fn}() is gone`);
  if (problems.length)
    throw new Error("SAFETY LOCK: build stopped, nothing will be published.\n  " + problems.join("\n  "));
}

// The page's scripts share one set of top-level names. A name declared twice (in one file or across files)
// silently replaces the first; b78 did this to DS() and broke the protocol-form draft. Parsing all the
// scripts together as one module turns that into a build error.
{
  const names = [...read("src/page.html").matchAll(/<!-- @js:([a-z]+) -->/g)].map((m) => m[1]);
  const all = names.map(readJs).join("\n;\n");
  // esbuild allows two functions with one name, so check those directly (top-level ones start a line)
  const seen = new Map(),
    twice = [];
  for (const n of names)
    for (const f of pieces(n))
      for (const m of read(f).matchAll(/^(?:async\s+)?function\s*\*?\s*([A-Za-z_$][\w$]*)\s*\(/gm))
        seen.has(m[1]) ? twice.push(`${m[1]} (${seen.get(m[1])} and ${f})`) : seen.set(m[1], f);
  if (twice.length) throw new Error("Top-level function declared twice: " + twice.join(", "));
  try {
    transformSync(all, {
      loader: "js",
      format: "esm",
      define: { COMMUNITY: "false", __BUILD_STAMP__: '""', __BUILD_NOTE__: '""' },
    });
  } catch (e) {
    const dup = (e.errors || []).filter((x) => /already been declared/.test(x.text));
    if (dup.length) throw new Error("Top-level name declared twice:\n" + dup.map((x) => "  " + x.text).join("\n"));
  }
}

function build(variant) {
  const community = variant === "community";
  const stamp = `${ver.date} · b${ver.build} ${variant}`;
  let page = read("src/page.html");

  page = page.replace(/<!-- @(personal|community) -->([\s\S]*?)<!-- @end -->/g, (_, who, body) =>
    who === variant ? body : "",
  );

  page = page.replace(/<!-- @css:([a-z]+) -->/g, (_, name) => {
    const css = transformSync(read(`src/css/${name}.css`), { loader: "css", minify: true, legalComments: "inline" }).code;
    return `<style>${css.trim()}</style>`;
  });

  page = page.replace(/<!-- @js:([a-z]+) -->/g, (_, name) => {
    const js = transformSync(readJs(name), {
      loader: "js",
      minify: true,
      legalComments: "inline",
      target: "es2020",
      // Plain browser scripts that share global names between them: never rename top-level names.
      format: undefined,
      define: {
        COMMUNITY: String(community),
        __BUILD_STAMP__: JSON.stringify(stamp),
        __BUILD_NOTE__: JSON.stringify(ver.note),
      },
    }).code;
    // "</script" inside a string would end the tag early.
    if (/<\/script/i.test(js)) throw new Error(`src/js/${name}.js contains "</script"`);
    return `<script>${js.trim()}</script>`;
  });

  // Third-party libraries, bundled into the page so it works offline (b77). Licence comments are kept.
  page = page.replace(/<!-- @lib:([a-z-]+) -->/g, (_, name) => {
    const lib = {
      qrcode: ["node_modules/qrcode-generator/qrcode.js", "qrcode-generator 1.4.4 · Copyright (c) 2009 Kazuhiko Arase · MIT licence"],
    }[name];
    if (!lib) throw new Error(`unknown library ${name}`);
    const [src, notice] = lib;
    const js = `/*! ${notice} */` + transformSync(read(src), { loader: "js", minify: true, legalComments: "inline", target: "es2020" }).code;
    if (/<\/script/i.test(js)) throw new Error(`${src} contains "</script"`);
    return `<script>${js.trim()}</script>`;
  });

  if (/@(css|js|lib|personal|community|end)\b/.test(page.replace(/<!--[^@][\s\S]*?-->/g, "")))
    throw new Error("a build marker was left in the page");

  mkdirSync(root + `dist/${variant}`, { recursive: true });
  writeFileSync(root + `dist/${variant}/index.html`, page);
  // Offline copy (b77): the page is fetched fresh when online and served from the cache when not.
  const sw = transformSync(read("src/sw.js"), {
    loader: "js",
    minify: true,
    target: "es2020",
    define: { __CACHE__: JSON.stringify(`kl-b${ver.build}-${variant}`) },
  }).code;
  if (/__CACHE__/.test(sw)) throw new Error("sw.js cache name not filled in");
  writeFileSync(root + `dist/${variant}/sw.js`, sw);
  console.log(`dist/${variant}/index.html  ${stamp}  ${(page.length / 1024).toFixed(0)} KB`);
}

const only = process.argv[2];
for (const v of ["personal", "community"]) if (!only || only === v) build(v);
