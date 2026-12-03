import { createServer } from "node:http";
import { inicializarBanco } from "./database.js";
import { lerJson } from "./middlewares/json.js";
import { tratarRotas } from "./routes.js";

const PORTA = 3333;
const db = await inicializarBanco();

const servidor = createServer(async (req, res) => {
  res.setHeader("Access-Control-Allow-Origin", "http://localhost:5173");
  res.setHeader(
    "Access-Control-Allow-Methods",
    "GET, POST, PUT, PATCH, DELETE, OPTIONS"
  );
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");

  if (req.method === "OPTIONS") {
    res.writeHead(204);
    res.end();
    return;
  }

  try {
    await lerJson(req);
    await tratarRotas(req, res, db);
  } catch (erro) {
    console.error(erro);

    const statusCode = erro.statusCode || 500;
    const mensagem =
      statusCode === 400
        ? erro.message
        : "Erro interno do servidor.";

    if (!res.writableEnded) {
      res.writeHead(statusCode, {
        "Content-Type": "application/json; charset=utf-8",
      });

      res.end(JSON.stringify({ erro: mensagem }));
    }
  }
});

servidor.listen(PORTA, () => {
  console.log(`Backend rodando em http://localhost:${PORTA}`);
});