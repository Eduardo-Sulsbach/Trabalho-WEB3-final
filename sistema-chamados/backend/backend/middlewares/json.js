export async function lerJson(req) {
  req.body = {};

  if (!["POST", "PUT", "PATCH"].includes(req.method)) {
    return;
  }

  let conteudo = "";

  for await (const parte of req) {
    conteudo += parte.toString();
  }

  if (!conteudo.trim()) {
    return;
  }

  try {
    req.body = JSON.parse(conteudo);
  } catch {
    const erro = new Error("O corpo da requisição não contém um JSON válido.");
    erro.statusCode = 400;
    throw erro;
  }
}