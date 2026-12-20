import { createReadStream, existsSync, statSync } from "node:fs";
import { createServer } from "node:http";
import { extname, join, normalize } from "node:path";
import { fileURLToPath } from "node:url";

const HOST = process.env.HOST || "127.0.0.1";
const PORT = Number(process.env.PORT) || 4173;
const BASE_PATH = (process.env.BASE_PATH || "/tictaccombat").replace(/\/+$/, "") || "";
const ROOT = fileURLToPath(new URL("../dist", import.meta.url));
const MIME_TYPES = {
  ".css": "text/css; charset=utf-8",
  ".html": "text/html; charset=utf-8",
  ".ico": "image/x-icon",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".png": "image/png",
  ".svg": "image/svg+xml",
  ".webmanifest": "application/manifest+json; charset=utf-8",
};

function send(response, status, body, type = "text/plain; charset=utf-8") {
  response.writeHead(status, { "Content-Type": type, "Cache-Control": "no-cache" });
  response.end(body);
}

const server = createServer((request, response) => {
  const url = new URL(request.url, `http://${request.headers.host || "localhost"}`);
  let pathname = decodeURIComponent(url.pathname);

  if (BASE_PATH && pathname === BASE_PATH) {
    response.writeHead(302, { Location: `${BASE_PATH}/${url.search}` });
    response.end();
    return;
  }

  if (BASE_PATH) {
    if (!pathname.startsWith(`${BASE_PATH}/`) && pathname !== BASE_PATH) {
      send(response, 404, "Not found");
      return;
    }
    pathname = pathname.slice(BASE_PATH.length) || "/";
  }

  const relativePath = pathname === "/" ? "index.html" : pathname.replace(/^\/+/, "");
  const filePath = normalize(join(ROOT, relativePath));

  if (!filePath.startsWith(ROOT) || !existsSync(filePath) || !statSync(filePath).isFile()) {
    send(response, 404, "Not found");
    return;
  }

  response.writeHead(200, {
    "Content-Type": MIME_TYPES[extname(filePath)] || "application/octet-stream",
    "Cache-Control": "no-cache",
  });
  createReadStream(filePath).pipe(response);
});

server.listen(PORT, HOST, () => {
  const prefix = BASE_PATH || "";
  console.log(`Tic Tac Combat Pages preview: http://${HOST}:${PORT}${prefix}/`);
});
