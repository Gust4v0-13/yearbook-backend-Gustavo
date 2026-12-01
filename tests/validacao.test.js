import test from "node:test";
import assert from "node:assert/strict";
import { validarId, validarEmail, validarTexto, validarUrlHttp } from "../utils/validacao.js";

test("validarId aceita apenas inteiros positivos seguros", () => {
  assert.equal(validarId("12"), 12);
  assert.equal(validarId("0"), null);
  assert.equal(validarId("-1"), null);
  assert.equal(validarId("abc"), null);
});

test("validarEmail verifica formato e tamanho", () => {
  assert.equal(validarEmail("pessoa@example.com"), true);
  assert.equal(validarEmail("invalido"), false);
  assert.equal(validarEmail(" pessoa@example.com "), true);
  assert.equal(validarEmail("x".repeat(250) + "@a.com"), false);
});

test("validarTexto verifica tipo, limite e obrigatoriedade", () => {
  assert.equal(validarTexto("Arte", 10, true), true);
  assert.equal(validarTexto("   ", 10, true), false);
  assert.equal(validarTexto("texto longo", 5), false);
  assert.equal(validarTexto(123, 10), false);
});

test("validarUrlHttp aceita apenas URLs HTTP e HTTPS", () => {
  assert.equal(validarUrlHttp("https://example.com/imagem.png"), true);
  assert.equal(validarUrlHttp("http://example.com"), true);
  assert.equal(validarUrlHttp("javascript:alert(1)"), false);
  assert.equal(validarUrlHttp("não é url"), false);
});
