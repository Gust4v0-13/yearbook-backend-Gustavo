import test from "node:test";
import assert from "node:assert/strict";
import limitarLogin from "../middlewares/rateLimit.js";

function respostaFake() {
  return {
    headers: {},
    statusCode: 200,
    body: null,
    set(nome, valor) { this.headers[nome] = valor; return this; },
    status(codigo) { this.statusCode = codigo; return this; },
    json(valor) { this.body = valor; return this; },
  };
}

test("rate limit distribuído permite tentativas dentro do limite", async () => {
  const anterior = {
    url: process.env.UPSTASH_REDIS_REST_URL,
    token: process.env.UPSTASH_REDIS_REST_TOKEN,
    vercel: process.env.VERCEL,
    fetch: globalThis.fetch,
  };

  try {
    process.env.UPSTASH_REDIS_REST_URL = "https://redis.example";
    process.env.UPSTASH_REDIS_REST_TOKEN = "token-teste";
    process.env.VERCEL = "1";
    globalThis.fetch = async (_url, opcoes) => {
      assert.equal(opcoes.method, "POST");
      assert.equal(opcoes.headers.Authorization, "Bearer token-teste");
      const comando = JSON.parse(opcoes.body);
      assert.equal(comando[0], "EVAL");
      assert.equal(comando[2], "1");
      return new Response(JSON.stringify({ result: [4, 60000] }), { status: 200 });
    };

    const req = { ip: "203.0.113.10", socket: {} };
    const res = respostaFake();
    let chamado = false;
    await limitarLogin(req, res, () => { chamado = true; });

    assert.equal(chamado, true);
    assert.equal(res.statusCode, 200);
    assert.equal(res.headers["RateLimit-Remaining"], "6");
  } finally {
    if (anterior.url === undefined) delete process.env.UPSTASH_REDIS_REST_URL;
    else process.env.UPSTASH_REDIS_REST_URL = anterior.url;
    if (anterior.token === undefined) delete process.env.UPSTASH_REDIS_REST_TOKEN;
    else process.env.UPSTASH_REDIS_REST_TOKEN = anterior.token;
    if (anterior.vercel === undefined) delete process.env.VERCEL;
    else process.env.VERCEL = anterior.vercel;
    globalThis.fetch = anterior.fetch;
  }
});

test("rate limit distribuído bloqueia após dez tentativas", async () => {
  const anterior = {
    url: process.env.UPSTASH_REDIS_REST_URL,
    token: process.env.UPSTASH_REDIS_REST_TOKEN,
    vercel: process.env.VERCEL,
    fetch: globalThis.fetch,
  };

  try {
    process.env.UPSTASH_REDIS_REST_URL = "https://redis.example";
    process.env.UPSTASH_REDIS_REST_TOKEN = "token-teste";
    process.env.VERCEL = "1";
    globalThis.fetch = async () =>
      new Response(JSON.stringify({ result: [11, 45000] }), { status: 200 });

    const res = respostaFake();
    let chamado = false;
    await limitarLogin({ ip: "203.0.113.11", socket: {} }, res, () => { chamado = true; });

    assert.equal(chamado, false);
    assert.equal(res.statusCode, 429);
    assert.equal(res.headers["Retry-After"], "45");
  } finally {
    if (anterior.url === undefined) delete process.env.UPSTASH_REDIS_REST_URL;
    else process.env.UPSTASH_REDIS_REST_URL = anterior.url;
    if (anterior.token === undefined) delete process.env.UPSTASH_REDIS_REST_TOKEN;
    else process.env.UPSTASH_REDIS_REST_TOKEN = anterior.token;
    if (anterior.vercel === undefined) delete process.env.VERCEL;
    else process.env.VERCEL = anterior.vercel;
    globalThis.fetch = anterior.fetch;
  }
});

test("rate limit falha fechado na Vercel quando Redis não está configurado", async () => {
  const anterior = {
    url: process.env.UPSTASH_REDIS_REST_URL,
    token: process.env.UPSTASH_REDIS_REST_TOKEN,
    vercel: process.env.VERCEL,
  };

  try {
    delete process.env.UPSTASH_REDIS_REST_URL;
    delete process.env.UPSTASH_REDIS_REST_TOKEN;
    process.env.VERCEL = "1";

    const res = respostaFake();
    let chamado = false;
    await limitarLogin({ ip: "203.0.113.12", socket: {} }, res, () => { chamado = true; });

    assert.equal(chamado, false);
    assert.equal(res.statusCode, 503);
  } finally {
    if (anterior.url === undefined) delete process.env.UPSTASH_REDIS_REST_URL;
    else process.env.UPSTASH_REDIS_REST_URL = anterior.url;
    if (anterior.token === undefined) delete process.env.UPSTASH_REDIS_REST_TOKEN;
    else process.env.UPSTASH_REDIS_REST_TOKEN = anterior.token;
    if (anterior.vercel === undefined) delete process.env.VERCEL;
    else process.env.VERCEL = anterior.vercel;
  }
});
