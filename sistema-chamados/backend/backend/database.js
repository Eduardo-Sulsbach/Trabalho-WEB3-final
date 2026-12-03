import { open } from "sqlite";
import sqlite3 from "sqlite3";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const pastaAtual = dirname(fileURLToPath(import.meta.url));
const caminhoBanco = resolve(pastaAtual, "database.sqlite");

export async function inicializarBanco() {
  const db = await open({
    filename: caminhoBanco,
    driver: sqlite3.Database,
  });

  await db.exec(`
    CREATE TABLE IF NOT EXISTS chamados (
      id TEXT PRIMARY KEY,
      titulo TEXT NOT NULL,
      descricao TEXT NOT NULL,
      solicitante TEXT NOT NULL,
      prioridade TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'Aberto',
      criado_em TEXT NOT NULL
    );
  `);

  return db;
}