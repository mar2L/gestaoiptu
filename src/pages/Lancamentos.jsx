import { useState } from "react";

function formatarMoeda(valor) {
  return Number(valor || 0).toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });
}

export default function Lancamentos({
  imoveis = [],
  lancamentos = [],
  onRegistrarLancamento,
  onRemoverLancamento,
}) {
  const [inscricao, setInscricao] = useState("");
  const [referencia, setReferencia] = useState("Cota Única 2026");
  const [valor, setValor] = useState("350");
  const [situacao, setSituacao] = useState("Pago");
  const [enviando, setEnviando] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    if (!inscricao.trim() || enviando) return;

    setEnviando(true);
    try {
      await onRegistrarLancamento({
        inscricao,
        referencia,
        valor: Number(valor) || 0,
        situacao,
      });
      setInscricao("");
      setReferencia("Cota Única 2026");
      setValor("350");
      setSituacao("Pago");
    } finally {
      setEnviando(false);
    }
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Lançamentos & Pagamentos de IPTU</h1>
          <p>Registe pagamentos de cotas únicas, parcelas e baixas de guias</p>
        </div>
      </div>

      <div className="card" style={{ marginBottom: "22px" }}>
        <h2 style={{ fontSize: "1.05rem", marginBottom: "12px" }}>
          Registar Lançamento / Baixa
        </h2>
        <form onSubmit={handleSubmit}>
          <div className="form-row">
            <input
              type="text"
              className="input"
              list="lista-inscricoes-iptu"
              placeholder="Inscrição do imóvel"
              value={inscricao}
              onChange={(e) => setInscricao(e.target.value)}
              required
            />
            <datalist id="lista-inscricoes-iptu">
              {imoveis.map((item) => (
                <option key={item.id} value={item.inscricao}>
                  {item.endereco}
                </option>
              ))}
            </datalist>

            <input
              type="text"
              className="input"
              placeholder="Ex: Cota Única 2026 ou Parcela 02/10"
              value={referencia}
              onChange={(e) => setReferencia(e.target.value)}
              required
            />

            <input
              type="number"
              min="0"
              step="0.01"
              className="input"
              placeholder="Valor (R$)"
              value={valor}
              onChange={(e) => setValor(e.target.value)}
              required
            />

            <select
              className="select"
              value={situacao}
              onChange={(e) => setSituacao(e.target.value)}
            >
              <option value="Pago">Pago (baixa efetuada)</option>
              <option value="Aberto">Em Aberto</option>
              <option value="Atrasado">Atrasado</option>
            </select>
          </div>
          <button type="submit" className="btn-primary" disabled={enviando}>
            {enviando ? "A guardar..." : "Guardar Lançamento"}
          </button>
        </form>
      </div>

      <div className="card">
        <h2 style={{ fontSize: "1.05rem", marginBottom: "14px" }}>
          Histórico de Lançamentos ({lancamentos.length})
        </h2>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Quando</th>
                <th>Inscrição</th>
                <th>Referência</th>
                <th>Valor</th>
                <th>Situação</th>
                <th>Ações</th>
              </tr>
            </thead>
            <tbody>
              {lancamentos.length === 0 ? (
                <tr>
                  <td colSpan={6} style={{ color: "var(--muted)" }}>
                    Nenhum lançamento registado ainda.
                  </td>
                </tr>
              ) : (
                lancamentos.map((item) => (
                  <tr key={item.id}>
                    <td>{item.data_label || "Hoje"}</td>
                    <td>
                      <strong>{item.inscricao}</strong>
                    </td>
                    <td>{item.referencia}</td>
                    <td>{formatarMoeda(item.valor)}</td>
                    <td>
                      <span
                        className={`badge ${
                          item.situacao === "Pago"
                            ? "badge-pago"
                            : item.situacao === "Atrasado"
                            ? "badge-atrasado"
                            : ""
                        }`}
                      >
                        {item.situacao}
                      </span>
                    </td>
                    <td>
                      <button
                        type="button"
                        className="btn-danger"
                        onClick={() => onRemoverLancamento(item.id)}
                      >
                        Remover
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}