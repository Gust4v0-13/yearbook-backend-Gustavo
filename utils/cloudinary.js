import { createHash } from "node:crypto";

function assinatura(params, apiSecret) {
  const texto = Object.keys(params)
    .sort()
    .map((chave) => `${chave}=${params[chave]}`)
    .join("&");
  return createHash("sha1").update(texto + apiSecret).digest("hex");
}

function credenciais() {
  const { CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET } = process.env;
  if (!CLOUDINARY_CLOUD_NAME || !CLOUDINARY_API_KEY || !CLOUDINARY_API_SECRET) {
    throw new Error("Cloudinary não está configurado no ambiente.");
  }
  return { cloud: CLOUDINARY_CLOUD_NAME, key: CLOUDINARY_API_KEY, secret: CLOUDINARY_API_SECRET };
}

export async function enviarImagemCloudinary(buffer, mimetype, desenhoId) {
  const { cloud, key, secret } = credenciais();
  const timestamp = Math.floor(Date.now() / 1000);
  const params = {
    folder: "portfolio-desenhos",
    public_id: `desenho-${desenhoId}-${timestamp}`,
    timestamp,
  };
  const form = new FormData();
  form.append("file", new Blob([buffer], { type: mimetype }), "desenho");
  form.append("api_key", key);
  for (const [nome, valor] of Object.entries(params)) form.append(nome, String(valor));
  form.append("signature", assinatura(params, secret));

  const resposta = await fetch(`https://api.cloudinary.com/v1_1/${cloud}/image/upload`, {
    method: "POST",
    body: form,
  });
  const dados = await resposta.json();
  if (!resposta.ok || !dados.secure_url || !dados.public_id) {
    throw new Error(dados.error?.message || "Falha ao enviar imagem para o Cloudinary.");
  }
  return { imagemUrl: dados.secure_url, imagemPublicId: dados.public_id };
}

export async function excluirImagemCloudinary(publicId) {
  if (!publicId) return;
  const { cloud, key, secret } = credenciais();
  const timestamp = Math.floor(Date.now() / 1000);
  const params = { public_id: publicId, timestamp };
  const form = new FormData();
  form.append("public_id", publicId);
  form.append("timestamp", String(timestamp));
  form.append("api_key", key);
  form.append("signature", assinatura(params, secret));

  const resposta = await fetch(`https://api.cloudinary.com/v1_1/${cloud}/image/destroy`, {
    method: "POST",
    body: form,
  });
  const dados = await resposta.json();
  if (!resposta.ok || !["ok", "not found"].includes(dados.result)) {
    throw new Error(dados.error?.message || "Falha ao excluir imagem do Cloudinary.");
  }
}
