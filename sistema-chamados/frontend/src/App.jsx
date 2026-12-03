import { useEffect, useState } from "react";
import "./App.css";

const API_URL = "http://localhost:3333";

const FORMULARIO_VAZIO = {
  titulo: "",
  descricao: "",
  solicitante: "",
  prioridade: "Media",
};

async function requisicaoApi(caminho, opcoes = {}) {
  const headers = new Headers(opcoes.headers || {});
  headers.set("Accept", "application/json");

  if (opcoes.body !== undefined) {
    headers.set("Content-Type", "application/json");
  }

  let resposta;

  try {
    resposta = await fetch(`${API_URL}${caminho}`, {
      ...opcoes,
      headers,
    });
  } catch {
    throw new Error(
      "Não foi possível conectar ao servidor. Confira se o backend está ligado."
    );
  }

  let dados = null;
  const texto = await resposta.text();

  if (texto) {
    try {
      dados = JSON.parse(texto);
    } catch {
      dados = null;
    }
  }

  if (!resposta.ok) {
    throw new Error(
      dados?.erro ||
        dados?.mensagem ||
        `A requisição falhou (HTTP ${resposta.status}).`
    );
  }

  return dados;
}

function formatarData(data) {
  if (!data) {
    return "Data indisponível";
  }

  const dataConvertida = new Date(data);

  if (Number.isNaN(dataConvertida.getTime())) {
    return "Data indisponível";
  }

  return new Intl.DateTimeFormat("pt-BR", {
    dateStyle: "short",
    timeStyle: "short",
  }).format(dataConvertida);
}

function mostrarPrioridade(prioridade) {
  return prioridade === "Media" ? "Média" : prioridade;
}

export default function App() {
  const [chamados, setChamados] = useState([]);
  const [formulario, setFormulario] = useState({ ...FORMULARIO_VAZIO });
  const [idEmEdicao, setIdEmEdicao] = useState(null);
  const [chamadoDetalhe, setChamadoDetalhe] = useState(null);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState("");
  const [mensagem, setMensagem] = useState("");

  async function carregarChamados() {
    setCarregando(true);

    try {
      const dados = await requisicaoApi("/chamados");
      setChamados(Array.isArray(dados) ? dados : []);
      setErro("");
    } catch (erroApi) {
      setErro(erroApi.message);
    } finally {
      setCarregando(false);
    }
  }

  useEffect(() => {
    carregarChamados();
  }, []);

  function atualizarCampo(campo, valor) {
    setFormulario((atual) => ({
      ...atual,
      [campo]: valor,
    }));
  }

  function limparFormulario() {
    setFormulario({ ...FORMULARIO_VAZIO });
    setIdEmEdicao(null);
  }

  async function salvarChamado(evento) {
    evento.preventDefault();
    setErro("");
    setMensagem("");

    const estaEditando = Boolean(idEmEdicao);
    const caminho = estaEditando
      ? `/chamados/${idEmEdicao}`
      : "/chamados";

    try {
      const dados = await requisicaoApi(caminho, {
        method: estaEditando ? "PUT" : "POST",
        body: JSON.stringify(formulario),
      });

      setMensagem(
        dados?.mensagem ||
          (estaEditando
            ? "Chamado atualizado com sucesso."
            : "Chamado criado com sucesso.")
      );

      limparFormulario();
      await carregarChamados();
    } catch (erroApi) {
      setErro(erroApi.message);
    }
  }

  function prepararEdicao(chamado) {
    setFormulario({
      titulo: chamado.titulo,
      descricao: chamado.descricao,
      solicitante: chamado.solicitante,
      prioridade: chamado.prioridade,
    });

    setIdEmEdicao(chamado.id);
    setErro("");
    setMensagem("");

    document
      .getElementById("formulario-chamado")
      ?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  async function verDetalhes(id) {
    setErro("");
    setMensagem("");

    try {
      const chamado = await requisicaoApi(`/chamados/${id}`);
      setChamadoDetalhe(chamado);
    } catch (erroApi) {
      setErro(erroApi.message);
    }
  }

  async function alternarStatus(chamado) {
    setErro("");
    setMensagem("");

    try {
      const dados = await requisicaoApi(
        `/chamados/${chamado.id}/status`,
        {
          method: "PATCH",
          body: JSON.stringify({}),
        }
      );

      setMensagem(
        dados?.mensagem || "Status do chamado atualizado com sucesso."
      );

      await carregarChamados();

      if (chamadoDetalhe?.id === chamado.id) {
        setChamadoDetalhe(dados.chamado);
      }
    } catch (erroApi) {
      setErro(erroApi.message);
    }
  }

  const totalAbertos = chamados.filter(
    (chamado) => chamado.status === "Aberto"
  ).length;

  const totalResolvidos = chamados.filter(
    (chamado) => chamado.status === "Resolvido"
  ).length;

  return (
    <main className="pagina">
      <header className="topo">
        <div className="topo-conteudo">
          <div className="marca">CS</div>
          <div>
            <p className="sobretitulo">SUPORTE TÉCNICO</p>
            <h1>Central de Chamados</h1>
            <p className="subtitulo">
              Registre, acompanhe e resolva solicitações de suporte.
            </p>
          </div>
        </div>
      </header>

      <section className="resumo" aria-label="Resumo dos chamados">
        <article className="resumo-card">
          <span className="resumo-rotulo">Total de chamados</span>
          <strong>{chamados.length}</strong>
        </article>

        <article className="resumo-card resumo-abertos">
          <span className="resumo-rotulo">Abertos</span>
          <strong>{totalAbertos}</strong>
        </article>

        <article className="resumo-card resumo-resolvidos">
          <span className="resumo-rotulo">Resolvidos</span>
          <strong>{totalResolvidos}</strong>
        </article>
      </section>

      <div className="conteudo">
        {erro && (
          <div className="alerta alerta-erro" role="alert">
            <span>{erro}</span>
            <button
              type="button"
              className="fechar-alerta"
              onClick={() => setErro("")}
              aria-label="Fechar alerta"
            >
              ×
            </button>
          </div>
        )}

        {mensagem && (
          <div className="alerta alerta-sucesso" role="status">
            <span>{mensagem}</span>
            <button
              type="button"
              className="fechar-alerta"
              onClick={() => setMensagem("")}
              aria-label="Fechar mensagem"
            >
              ×
            </button>
          </div>
        )}

        <section
          className="painel formulario-painel"
          id="formulario-chamado"
        >
          <div className="titulo-painel">
            <div>
              <p className="sobretitulo">ATENDIMENTO</p>
              <h2>{idEmEdicao ? "Editar chamado" : "Abrir chamado"}</h2>
            </div>
            {idEmEdicao && <span className="etiqueta-edicao">Em edição</span>}
          </div>

          <form onSubmit={salvarChamado}>
            <div className="grade-formulario">
              <label className="campo campo-largo">
                <span>Título</span>
                <input
                  type="text"
                  value={formulario.titulo}
                  onChange={(evento) =>
                    atualizarCampo("titulo", evento.target.value)
                  }
                  placeholder="Ex.: Impressora não imprime"
                  required
                />
              </label>

              <label className="campo">
                <span>Solicitante</span>
                <input
                  type="text"
                  value={formulario.solicitante}
                  onChange={(evento) =>
                    atualizarCampo("solicitante", evento.target.value)
                  }
                  placeholder="Nome de quem solicita"
                  required
                />
              </label>

              <label className="campo">
                <span>Prioridade</span>
                <select
                  value={formulario.prioridade}
                  onChange={(evento) =>
                    atualizarCampo("prioridade", evento.target.value)
                  }
                  required
                >
                  <option value="Baixa">Baixa</option>
                  <option value="Media">Média</option>
                  <option value="Alta">Alta</option>
                </select>
              </label>

              <label className="campo campo-largo">
                <span>Descrição</span>
                <textarea
                  value={formulario.descricao}
                  onChange={(evento) =>
                    atualizarCampo("descricao", evento.target.value)
                  }
                  placeholder="Explique o problema e informe os detalhes necessários."
                  rows="4"
                  required
                />
              </label>
            </div>

            <div className="acoes-formulario">
              <button type="submit" className="botao botao-principal">
                {idEmEdicao ? "Salvar alterações" : "Cadastrar chamado"}
              </button>

              {idEmEdicao && (
                <button
                  type="button"
                  className="botao botao-secundario"
                  onClick={limparFormulario}
                >
                  Cancelar edição
                </button>
              )}
            </div>
          </form>
        </section>

        <section className="painel lista-painel">
          <div className="titulo-painel titulo-lista">
            <div>
              <p className="sobretitulo">ACOMPANHAMENTO</p>
              <h2>Chamados registrados</h2>
            </div>
            <span className="contador">
              {chamados.length} {chamados.length === 1 ? "chamado" : "chamados"}
            </span>
          </div>

          {carregando ? (
            <p className="estado-vazio">Carregando chamados…</p>
          ) : chamados.length === 0 ? (
            <div className="estado-vazio">
              <div className="icone-vazio">✓</div>
              <h3>Nenhum chamado por enquanto</h3>
              <p>Use o formulário acima para registrar a primeira solicitação.</p>
            </div>
          ) : (
            <div className="lista-chamados">
              {chamados.map((chamado) => (
                <article className="card-chamado" key={chamado.id}>
                  <div className="card-conteudo">
                    <div className="card-cabecalho">
                      <h3>{chamado.titulo}</h3>
                      <div className="etiquetas">
                        <span
                          className={`etiqueta prioridade-${chamado.prioridade.toLowerCase()}`}
                        >
                          {mostrarPrioridade(chamado.prioridade)}
                        </span>
                        <span
                          className={`etiqueta status-${chamado.status.toLowerCase()}`}
                        >
                          {chamado.status}
                        </span>
                      </div>
                    </div>

                    <p className="descricao-resumo">{chamado.descricao}</p>

                    <div className="dados-chamado">
                      <span>
                        Solicitante: <strong>{chamado.solicitante}</strong>
                      </span>
                      <span>Aberto em {formatarData(chamado.criado_em)}</span>
                    </div>

                    <div className="acoes-chamado">
                      <button
                        type="button"
                        className="botao botao-detalhes"
                        onClick={() => verDetalhes(chamado.id)}
                      >
                        Ver detalhes
                      </button>

                      <button
                        type="button"
                        className="botao botao-secundario"
                        onClick={() => prepararEdicao(chamado)}
                      >
                        Editar
                      </button>

                      <button
                        type="button"
                        className={`botao ${
                          chamado.status === "Aberto"
                            ? "botao-resolver"
                            : "botao-reabrir"
                        }`}
                        onClick={() => alternarStatus(chamado)}
                      >
                        {chamado.status === "Aberto" ? "Concluir" : "Reabrir"}
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      </div>

      {chamadoDetalhe && (
        <div
          className="modal-fundo"
          onMouseDown={(evento) => {
            if (evento.target === evento.currentTarget) {
              setChamadoDetalhe(null);
            }
          }}
        >
          <section
            className="modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="titulo-detalhe"
          >
            <div className="modal-cabecalho">
              <div>
                <p className="sobretitulo">DETALHES DO CHAMADO</p>
                <h2 id="titulo-detalhe">{chamadoDetalhe.titulo}</h2>
              </div>
              <button
                type="button"
                className="botao-fechar-modal"
                onClick={() => setChamadoDetalhe(null)}
                aria-label="Fechar detalhes"
              >
                ×
              </button>
            </div>

            <div className="detalhe-etiquetas">
              <span
                className={`etiqueta prioridade-${chamadoDetalhe.prioridade.toLowerCase()}`}
              >
                Prioridade: {mostrarPrioridade(chamadoDetalhe.prioridade)}
              </span>
              <span
                className={`etiqueta status-${chamadoDetalhe.status.toLowerCase()}`}
              >
                {chamadoDetalhe.status}
              </span>
            </div>

            <div className="detalhe-bloco">
              <span className="detalhe-rotulo">Descrição</span>
              <p>{chamadoDetalhe.descricao}</p>
            </div>

            <div className="detalhe-informacoes">
              <div>
                <span className="detalhe-rotulo">Solicitante</span>
                <strong>{chamadoDetalhe.solicitante}</strong>
              </div>
              <div>
                <span className="detalhe-rotulo">Data de abertura</span>
                <strong>{formatarData(chamadoDetalhe.criado_em)}</strong>
              </div>
            </div>
          </section>
        </div>
      )}
    </main>
  );
}