// Google palsu untuk tes: halaman pilih akun dan penukar kode, dengan aturan yang sama seperti aslinya.
import { createHash } from "node:crypto";
import { createServer } from "node:http";

const PORT = 3101, CLIENT = "tes-klien", SECRET = "tes-rahasia";
const encode = (value) => Buffer.from(JSON.stringify(value)).toString("base64url");

createServer(async (request, response) => {
  const url = new URL(request.url, `http://localhost:${PORT}`);
  if (url.pathname === "/auth") {
    const q = Object.fromEntries(url.searchParams);
    if (q.client_id !== CLIENT || q.code_challenge_method !== "S256") return response.writeHead(400).end();
    response.writeHead(200, { "content-type": "text/html" }).end(`<title>Google palsu</title><form action="/pilih">
      ${Object.entries(q).map(([k, v]) => `<input type="hidden" name="${k}" value="${v.replaceAll('"', "&quot;")}">`).join("")}
      <label>Sub <input name="sub"></label><label>Surel <input name="email"></label><label>Nama <input name="name"></label>
      <label><input type="checkbox" name="unverified"> Belum diverifikasi</label>
      <button>Lanjut</button><button name="cancel" value="1">Batal</button></form>`);
  } else if (url.pathname === "/pilih") {
    const q = Object.fromEntries(url.searchParams), back = new URL(q.redirect_uri);
    back.searchParams.set("state", q.state);
    if (q.cancel) back.searchParams.set("error", "access_denied");
    else back.searchParams.set("code", encode(q));
    response.writeHead(302, { location: back.href }).end();
  } else if (url.pathname === "/token" && request.method === "POST") {
    let body = "";
    for await (const chunk of request) body += chunk;
    const sent = Object.fromEntries(new URLSearchParams(body)), q = JSON.parse(Buffer.from(sent.code, "base64url").toString());
    const valid = sent.client_id === CLIENT && sent.client_secret === SECRET && sent.redirect_uri === q.redirect_uri
      && createHash("sha256").update(sent.code_verifier).digest("base64url") === q.code_challenge;
    if (!valid) return response.writeHead(400).end("invalid_grant");
    const claims = { iss: "https://accounts.google.com", aud: CLIENT, exp: Math.floor(Date.now() / 1000) + 3600, nonce: q.nonce, sub: q.sub, email: q.email, email_verified: !q.unverified, name: q.name };
    response.writeHead(200, { "content-type": "application/json" }).end(JSON.stringify({ id_token: `${encode({ alg: "none" })}.${encode(claims)}.` }));
  } else response.writeHead(url.pathname === "/" ? 200 : 404).end();
}).listen(PORT);
