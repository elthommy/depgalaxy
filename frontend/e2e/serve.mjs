// Static server for the built app. Not `vite preview`: Vite needs a native
// module, and the mounted node_modules only has the host platform's, which
// may not run in the Linux test image (e.g. on a macOS host).
import { readFile } from "node:fs/promises";
import { createServer } from "node:http";
import { extname, join, normalize } from "node:path";

const [root, port] = process.argv.slice(2);
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css" };

createServer(async (request, response) => {
  const { pathname } = new URL(request.url, "http://localhost");
  const file = pathname === "/" ? "index.html" : normalize(pathname);
  try {
    const body = await readFile(join(root, file));
    response.writeHead(200, { "Content-Type": TYPES[extname(file)] ?? "application/octet-stream" });
    response.end(body);
  } catch {
    response.writeHead(404).end();
  }
}).listen(Number(port), "localhost");
