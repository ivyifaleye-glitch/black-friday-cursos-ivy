// Vercel Serverless Function: POST /api/palavras
// Confere as 3 palavras secretas das lives e, se estiverem certas,
// devolve o link do PDF. As palavras ficam nas variáveis de ambiente
// PALAVRA_1, PALAVRA_2 e PALAVRA_3 (Vercel → Settings → Environment Variables).
// Opcional: MAILCHIMP_API_KEY e MAILCHIMP_LIST_ID para marcar a pessoa com a tag "magia-brilho".

const crypto = require("crypto");

const LINK_PDF = "/erveira/r-8a327955b1c3f189597be510/receita-brilho.pdf";
const TAG_MAILCHIMP = "magia-brilho";

function normalizar(txt) {
  return String(txt || "")
    .normalize("NFD").replace(/[̀-ͯ]/g, "") // tira acentos
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");                     // tira espaços e sinais
}

async function marcarNoMailchimp(email, nome) {
  const key = process.env.MAILCHIMP_API_KEY;
  const lista = process.env.MAILCHIMP_LIST_ID;
  if (!key || !lista || !email) return;
  const dc = key.split("-")[1];
  const hash = crypto.createHash("md5").update(email.toLowerCase()).digest("hex");
  const base = `https://${dc}.api.mailchimp.com/3.0/lists/${lista}/members/${hash}`;
  const auth = "Basic " + Buffer.from("x:" + key).toString("base64");
  try {
    await fetch(base, {
      method: "PUT",
      headers: { Authorization: auth, "Content-Type": "application/json" },
      body: JSON.stringify({ email_address: email, status_if_new: "subscribed", merge_fields: nome ? { FNAME: nome } : {} })
    });
    await fetch(base + "/tags", {
      method: "POST",
      headers: { Authorization: auth, "Content-Type": "application/json" },
      body: JSON.stringify({ tags: [{ name: TAG_MAILCHIMP, status: "active" }] })
    });
  } catch (e) {
    console.error("Mailchimp:", e.message); // não impede a pessoa de baixar
  }
}

module.exports = async (req, res) => {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ ok: false, erro: "metodo" });
  }

  const certas = [process.env.PALAVRA_1, process.env.PALAVRA_2, process.env.PALAVRA_3].map(normalizar);
  if (certas.some(p => !p)) {
    return res.status(200).json({ ok: false, erro: "fechado" });
  }

  let body = req.body || {};
  if (typeof body === "string") { try { body = JSON.parse(body); } catch { body = {}; } }

  const nome = String(body.nome || "").trim().slice(0, 60);
  const email = String(body.email || "").trim().slice(0, 120);
  const enviadas = [body.p1, body.p2, body.p3].map(normalizar);

  if (!nome || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || enviadas.some(p => !p)) {
    return res.status(200).json({ ok: false, erro: "campos" });
  }

  // Aceita as palavras em qualquer ordem
  const ok = [...certas].sort().join("|") === [...enviadas].sort().join("|");
  const acertos = enviadas.filter(p => certas.includes(p)).length;

  console.log(JSON.stringify({ evento: "palavras", email, ok, acertos }));

  if (!ok) return res.status(200).json({ ok: false, erro: "palavras", acertos });

  await marcarNoMailchimp(email, nome.split(/\s+/)[0]);
  return res.status(200).json({ ok: true, link: LINK_PDF });
};
