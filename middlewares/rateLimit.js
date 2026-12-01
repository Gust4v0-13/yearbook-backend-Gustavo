import { createHash } from "node:crypto";

const JANELA_MS = 15 * 60 * 1000;
const LIMITE = 10;
const tentativasLocais = new Map();

const SCRIPT_REDIS = `
local quantidade = redis.call("INCR", KEYS[1])
if quantidade == 1 then
  redis.call("PEXPIRE", KEYS[1], ARGV[1])
end
local restante = redis.call("PTTL", KEYS[1])
return { quantidade, restante }
`;

function limitarLocalmente(req) {
  const agora = Date.now();
  const chave = req.ip || req.socket?.remoteAddress || "desconhecido";
  let registro = tentativasLocais.get(chave);

  if (!registro || agora - registro.inicio >= JANELA_MS) {
    registro = { inicio: agora, quantidade: 0 };
  }

  registro.quantidade += 1;
  tentativasLocais.set(chave, registro);

  if (tentativasLocais.size > 5000) {
    for (const [ip, item] of tentativasLocais) {
      if (agora - item.inicio >= JANELA_MS) tentativasLocais.delete(ip);
    }
  }

  return {
    permitido: registro.quantidade <= LIMITE,
    restante: Math.max(0, LIMITE - registro.quantidade),
    retryAfter: Math.max(1, Math.ceil((JANELA_MS - (agora - registro.inicio)) / 1000)),
  };
}

async function limitarComRedis(req) {
  const url = process.env.UPSTASH_REDIS_REST_URL?.replace(/\/$/, "");
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;
  if (!url || !token) throw new Error("Upstash Redis não configurado");

  const ip = req.ip || req.socket?.remoteAddress || "desconhecido";
  const hashIp = createHash("sha256").update(ip).digest("hex");
  const chave = `rate-limit:login:${hashIp}`;

  const resposta = await fetch(url, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(["EVAL", SCRIPT_REDIS, "1", chave, String(JANELA_MS)]),
    signal: AbortSignal.timeout(3000),
  });

  if (!resposta.ok) throw new Error(`Upstash respondeu HTTP ${resposta.status}`);
  const dados = await resposta.json();
  if (dados.error) throw new Error("Falha ao executar o limitador no Redis");

  const [quantidade, ttl] = dados.result ?? [];
  if (!Number.isFinite(Number(quantidade)) || !Number.isFinite(Number(ttl))) {
    throw new Error("Resposta inválida do Redis");
  }

  return {
    permitido: Number(quantidade) <= LIMITE,
    restante: Math.max(0, LIMITE - Number(quantidade)),
    retryAfter: Math.max(1, Math.ceil(Number(ttl) / 1000)),
  };
}

export default async function limitarLogin(req, res, next) {
  try {
    // Em produção/serverless, nunca recua silenciosamente para memória local.
    const resultado = process.env.VERCEL === "1" || process.env.UPSTASH_REDIS_REST_URL
      ? await limitarComRedis(req)
      : limitarLocalmente(req);

    res.set("RateLimit-Limit", String(LIMITE));
    res.set("RateLimit-Remaining", String(resultado.restante));

    if (!resultado.permitido) {
      res.set("Retry-After", String(resultado.retryAfter));
      return res.status(429).json({
        erro: "Muitas tentativas de login. Tente novamente mais tarde.",
      });
    }

    return next();
  } catch (erro) {
    console.error("Falha no limitador de login:", erro.message);
    return res.status(503).json({
      erro: "Serviço de autenticação temporariamente indisponível.",
    });
  }
}
