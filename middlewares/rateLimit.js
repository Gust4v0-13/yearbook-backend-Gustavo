const tentativas = new Map();
const JANELA_MS = 15 * 60 * 1000;
const LIMITE = 10;

// Limitador simples por processo. Em produção serverless, use um store compartilhado
// (Redis ou serviço equivalente) para manter o limite entre instâncias.
export default function limitarLogin(req, res, next) {
  const agora = Date.now();
  const chave = req.ip || req.socket.remoteAddress || "desconhecido";
  let registro = tentativas.get(chave);

  if (!registro || agora - registro.inicio >= JANELA_MS) {
    registro = { inicio: agora, quantidade: 0 };
  }

  registro.quantidade += 1;
  tentativas.set(chave, registro);

  if (registro.quantidade > LIMITE) {
    const restante = Math.ceil((JANELA_MS - (agora - registro.inicio)) / 1000);
    res.set("Retry-After", String(restante));
    return res.status(429).json({ erro: "Muitas tentativas de login. Tente novamente mais tarde." });
  }

  // Limpeza oportunista para evitar crescimento indefinido do Map.
  if (tentativas.size > 5000) {
    for (const [ip, item] of tentativas) {
      if (agora - item.inicio >= JANELA_MS) tentativas.delete(ip);
    }
  }
  next();
}
