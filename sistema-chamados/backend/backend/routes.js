import { randomUUID } from "node:crypto";

const prioridadesValidas = ["Baixa", "Media", "Alta"];
const statusValidos = ["Aberto", "Resolvido"];

function responder(res, statusCode, dados) {
  res.writeHead(statusCode, {
    "Content-Type": "application/json; charset=utf-8",
  });

  res.end(JSON.stringify(dados));
}

function corpoValido(body) {
  return body !== null && typeof body === "object" && !Array.isArray(body);
}

function campoDeTextoValido(valor) {
  return typeof valor === "string" && valor.trim().length > 0;
}

function validarCamposObrigatorios(body) {
  const campos = ["titulo", "descricao", "solicitante", "prioridade"];

  for (const campo of campos) {
    if (!campoDeTextoValido(body[campo])) {
      return `O campo "${campo}" é obrigatório.`;
    }
  }

  if (!prioridadesValidas.includes(body.prioridade)) {
    return "A prioridade deve ser Baixa, Media ou Alta.";
  }

  return null;
}

export async function tratarRotas(req, res, db) {
  const url = new URL(req.url, "http://localhost");
  const caminho = url.pathname;
  const partes = caminho.split("/").filter(Boolean);

  if (caminho === "/chamados" && req.method === "GET") {
    const chamados = await db.all(
      "SELECT * FROM chamados ORDER BY criado_em DESC"
    );

    return responder(res, 200, chamados);
  }

  if (caminho === "/chamados" && req.method === "POST") {
    if (!corpoValido(req.body)) {
      return responder(res, 400, {
        erro: "O corpo da requisição deve ser um objeto JSON.",
      });
    }

    const erroValidacao = validarCamposObrigatorios(req.body);

    if (erroValidacao) {
      return responder(res, 400, { erro: erroValidacao });
    }

    const chamado = {
      id: randomUUID(),
      titulo: req.body.titulo.trim(),
      descricao: req.body.descricao.trim(),
      solicitante: req.body.solicitante.trim(),
      prioridade: req.body.prioridade,
      status: "Aberto",
      criado_em: new Date().toISOString(),
    };

    await db.run(
      `INSERT INTO chamados
        (id, titulo, descricao, solicitante, prioridade, status, criado_em)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      chamado.id,
      chamado.titulo,
      chamado.descricao,
      chamado.solicitante,
      chamado.prioridade,
      chamado.status,
      chamado.criado_em
    );

    return responder(res, 201, {
      mensagem: "Chamado criado com sucesso.",
      chamado,
    });
  }

  if (partes.length === 2 && partes[0] === "chamados") {
    const id = partes[1];

    if (req.method === "GET") {
      const chamado = await db.get(
        "SELECT * FROM chamados WHERE id = ?",
        id
      );

      if (!chamado) {
        return responder(res, 404, {
          erro: "Chamado não encontrado.",
        });
      }

      return responder(res, 200, chamado);
    }

    if (req.method === "PUT") {
      if (!corpoValido(req.body)) {
        return responder(res, 400, {
          erro: "O corpo da requisição deve ser um objeto JSON.",
        });
      }

      const atual = await db.get(
        "SELECT * FROM chamados WHERE id = ?",
        id
      );

      if (!atual) {
        return responder(res, 404, {
          erro: "Chamado não encontrado.",
        });
      }

      for (const campo of ["titulo", "descricao", "solicitante"]) {
        const valor = req.body[campo];

        if (
          valor !== undefined &&
          valor !== null &&
          !campoDeTextoValido(valor)
        ) {
          return responder(res, 400, {
            erro: `O campo "${campo}" não pode ficar vazio.`,
          });
        }
      }

      if (
        req.body.prioridade !== undefined &&
        req.body.prioridade !== null &&
        !prioridadesValidas.includes(req.body.prioridade)
      ) {
        return responder(res, 400, {
          erro: "A prioridade deve ser Baixa, Media ou Alta.",
        });
      }

      const titulo = req.body.titulo ?? atual.titulo;
      const descricao = req.body.descricao ?? atual.descricao;
      const solicitante = req.body.solicitante ?? atual.solicitante;
      const prioridade = req.body.prioridade ?? atual.prioridade;

      await db.run(
        `UPDATE chamados
         SET titulo = ?, descricao = ?, solicitante = ?, prioridade = ?
         WHERE id = ?`,
        titulo.trim(),
        descricao.trim(),
        solicitante.trim(),
        prioridade,
        id
      );

      const atualizado = await db.get(
        "SELECT * FROM chamados WHERE id = ?",
        id
      );

      return responder(res, 200, {
        mensagem: "Chamado atualizado com sucesso.",
        chamado: atualizado,
      });
    }
  }

  if (
    partes.length === 3 &&
    partes[0] === "chamados" &&
    partes[2] === "status" &&
    req.method === "PATCH"
  ) {
    if (!corpoValido(req.body)) {
      return responder(res, 400, {
        erro: "O corpo da requisição deve ser um objeto JSON.",
      });
    }

    const id = partes[1];

    const atual = await db.get(
      "SELECT * FROM chamados WHERE id = ?",
      id
    );

    if (!atual) {
      return responder(res, 404, {
        erro: "Chamado não encontrado.",
      });
    }

    let novoStatus;

    if (req.body.status === undefined) {
      novoStatus = atual.status === "Aberto" ? "Resolvido" : "Aberto";
    } else {
      novoStatus = req.body.status;

      if (!statusValidos.includes(novoStatus)) {
        return responder(res, 400, {
          erro: "O status deve ser Aberto ou Resolvido.",
        });
      }
    }

    await db.run(
      "UPDATE chamados SET status = ? WHERE id = ?",
      novoStatus,
      id
    );

    const atualizado = await db.get(
      "SELECT * FROM chamados WHERE id = ?",
      id
    );

    return responder(res, 200, {
      mensagem: "Status do chamado atualizado com sucesso.",
      chamado: atualizado,
    });
  }

  return responder(res, 404, {
    erro: "Rota não encontrada.",
  });
}