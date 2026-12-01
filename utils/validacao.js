export function validarId(valor) {
  const id = Number(valor);
  return Number.isSafeInteger(id) && id > 0 ? id : null;
}

export function validarEmail(valor) {
  return typeof valor === "string" &&
    valor.length <= 254 &&
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(valor.trim());
}

export function validarTexto(valor, limite, obrigatorio = false) {
  if (typeof valor !== "string" || valor.length > limite) return false;
  return obrigatorio ? valor.trim().length > 0 : true;
}

export function validarUrlHttp(valor) {
  if (typeof valor !== "string" || valor.length > 2000) return false;
  try {
    const url = new URL(valor);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}
