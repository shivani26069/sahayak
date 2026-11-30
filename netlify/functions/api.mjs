import { createRequire } from "node:module";
import { Readable } from "node:stream";

const require = createRequire(import.meta.url);
const { requestHandler } = require("../../server.js");

function apiPath(event) {
  const raw = event.rawUrl || event.rawURL || event.path || "/";
  const url = new URL(raw, "https://netlify.local");
  let pathname = url.pathname;
  const functionPrefix = "/.netlify/functions/api";
  if (pathname.startsWith(functionPrefix)) {
    pathname = "/api" + pathname.slice(functionPrefix.length);
  }
  if (!pathname.startsWith("/api/")) pathname = "/api/" + pathname.replace(/^\/+/, "");
  return pathname + url.search;
}

export const handler = async event => {
  const payload = event.body
    ? Buffer.from(event.body, event.isBase64Encoded ? "base64" : "utf8")
    : Buffer.alloc(0);
  const req = Readable.from(payload.length ? [payload] : []);
  req.method = event.httpMethod || "GET";
  req.url = apiPath(event);
  req.headers = event.headers || {};
  req.socket = { remoteAddress: req.headers["x-forwarded-for"] || "" };

  let statusCode = 200;
  let headers = {};
  const response = await new Promise((resolve, reject) => {
    req.on("error", reject);
    const res = {
      headersSent: false,
      writeHead(code, values = {}) {
        statusCode = code;
        headers = values;
        this.headersSent = true;
      },
      end(body = "") {
        resolve(Buffer.isBuffer(body) ? body : Buffer.from(String(body)));
      },
    };
    Promise.resolve(requestHandler(req, res)).catch(reject);
  });
  const isBinary = /audio\/wav/i.test(headers["Content-Type"] || "");
  return {
    statusCode,
    headers,
    body: isBinary ? response.toString("base64") : response.toString("utf8"),
    ...(isBinary ? { isBase64Encoded: true } : {}),
  };
};
