import { spawn } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const publicDir = path.join(root, ".output", "public");
const distDir = path.join(root, "dist");
const serverEntry = path.join(root, ".output", "server", "index.mjs");

if (!fs.existsSync(publicDir) || !fs.existsSync(serverEntry)) {
  console.warn("[sync-dist] .output/public or .output/server/index.mjs missing, skipping.");
  process.exit(0);
}

fs.rmSync(distDir, { recursive: true, force: true });
fs.cpSync(publicDir, distDir, { recursive: true, force: true });

// Render index.html & key static route fallbacks from the built Nitro server
// so both static dist/ hosting and Node server hosting work with zero 404s.
const port = 43123;
const child = spawn(process.execPath, [serverEntry], {
  env: { ...process.env, NODE_ENV: "production", PORT: String(port), HOST: "127.0.0.1" },
  stdio: "ignore",
});

const routesToPrerender = [
  { urlPath: "/", outFile: "index.html" },
  { urlPath: "/admin", outFile: "admin/index.html" },
  { urlPath: "/admin/slides", outFile: "admin/slides/index.html" },
  { urlPath: "/admin/icons", outFile: "admin/icons/index.html" },
  { urlPath: "/admin/tools", outFile: "admin/tools/index.html" },
  { urlPath: "/slides", outFile: "slides/index.html" },
  { urlPath: "/auth", outFile: "auth/index.html" },
  { urlPath: "/teacher", outFile: "teacher/index.html" },
  { urlPath: "/routes", outFile: "routes/index.html" },
];

async function waitForServer() {
  for (let i = 0; i < 30; i++) {
    try {
      const res = await fetch(`http://127.0.0.1:${port}/`);
      if (res.ok) {
        return await res.text();
      }
    } catch {
      // wait for server startup
    }
    await new Promise((r) => setTimeout(r, 200));
  }
  return null;
}

try {
  const homeHtml = await waitForServer();
  if (!homeHtml) {
    console.warn("[sync-dist] Timed out capturing / HTML from Nitro server.");
  } else {
    fs.writeFileSync(path.join(distDir, "index.html"), homeHtml, "utf8");
    fs.writeFileSync(path.join(distDir, "404.html"), homeHtml, "utf8");

    for (const route of routesToPrerender.slice(1)) {
      try {
        const res = await fetch(`http://127.0.0.1:${port}${route.urlPath}`);
        if (res.ok) {
          const html = await res.text();
          const target = path.join(distDir, route.outFile);
          fs.mkdirSync(path.dirname(target), { recursive: true });
          fs.writeFileSync(target, html, "utf8");
        }
      } catch {
        // ignore individual route capture error
      }
    }
    console.log("[sync-dist] Generated dist/index.html, dist/404.html, and static route HTMLs.");
  }
} finally {
  child.kill("SIGTERM");
}
