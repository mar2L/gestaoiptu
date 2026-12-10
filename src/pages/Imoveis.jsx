import { useState } from "react";

function formatarMoeda(valor) {
  return Number(valor || 0).toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });
}

export default function Imoveis({
  imoveis = [],
  onAdicionarImovel,
  onRemoverImovel,
}) {
  const [busca, setBusca] = useState("");
  const [inscricao, setInscricao] = useState("");
  const [endereco, setEndereco] = useState("");
  const [proprietario, setProprietario] = useState("");
  const [valorAnual, setValorAnual] = useState("1450");
  const [status, setStatus] = useState("Pendente");
  const [enviando, setEnviando] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    if (!inscricao.trim() || !endereco.trim() || enviando) return;

    setEnviando(true);
    try {
      await onAdicionarImovel({
        inscricao,
        endereco,
        proprietario,
        valor_anual: Number(valorAnual) || 0,
        status,
      });
      setInscricao("");
      setEndereco("");
      setProprietario("");
      setValorAnual("1450");
      setStatus("Pendente");
    } finally {
      setEnviando(false);
    }
  }

  const filtrados = imoveis.filter(
    (item) =>
      item.inscricao.toLowerCase().includes(busca.toLowerCase()) ||
      item.endereco.toLowerCase().includes(busca.toLowerCase()) ||
      (item.proprietario || "").toLowerCase().includes(busca.toLowerCase())
  );

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Cadastro de Imóveis</h1>
          <p>Inscrições imobiliárias, contribuintes e valor anual de IPTU</p>
        </div>
      </div>

      <div className="card" style={{ marginBottom: "22px" }}>
        <h2 style={{ fontSize: "1.05rem", marginBottom: "12px" }}>
          Novo Imóvel
        </h2>
        <form onSubmit={handleSubmit}>
          <div className="form-row">
            <input
              type="text"
              className="input"
              placeholder="Inscrição imobiliária (ex: 01.04.122.0089)"
              value={inscricao}
              onChange={(e) => setInscricao(e.target.value)}
              required
            />
            <input
              type="text"
              className="input"
              placeholder="Endereço do imóvel"
              value={endereco}
              onChange={(e) => setEndereco(e.target.value)}
              required
            />
            <input
              type="text"
              className="input"
              placeholder="Proprietário / Contribuinte"
              value={proprietario}
              onChange={(e) => setProprietario(e.target.value)}
            />
            <input
              type="number"
              min="0"
              step="0.01"
              className="input"
              placeholder="Valor anual (R$)"
              value={valorAnual}
              onChange={(e) => setValorAnual(e.target.value)}
              required
            />
            <select
              className="select"
              value={status}
              onChange={(e) => setStatus(e.target.value)}
            >
              <option value="Pendente">Pendente</option>
              <option value="Quitado">Quitado</option>
              <option value="Em Atraso">Em Atraso</option>
            </select>
          </div>
          <button type="submit" className="btn-primary" disabled={enviando}>
            {enviando ? "A guardar..." : "Adicionar Imóvel"}
          </button>
        </form>
      </div>

      <div className="card">
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            gap: "12px",
            marginBottom: "14px",
            flexWrap: "wrap",
          }}
        >
          <h2 style={{ fontSize: "1.05rem" }}>
            Imóveis Registados ({filtrados.length})
          </h2>
          <input
            type="text"
            className="input"
            style={{ maxWidth: "300px" }}
            placeholder="Pesquisar inscrição, endereço ou nome..."
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
          />
        </div>

        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Inscrição</th>
                <th>Endereço</th>
                <th>Proprietário</th>
                <th>IPTU Anual</th>
                <th>Status</th>
                <th>Ações</th>
              </tr>
            </thead>
            <tbody>
              {filtrados.length === 0 ? (
                <tr>
                  <td colSpan={6} style={{ color: "var(--muted)" }}>
                    Nenhum imóvel encontrado.
                  </td>
                </tr>
              ) : (
                filtrados.map((item) => (
                  <tr key={item.id}>
                    <td>
                      <strong>{item.inscricao}</strong>
                    </td>
                    <td>{item.endereco}</td>
                    <td>{item.proprietario}</td>
                    <td>{formatarMoeda(item.valor_anual)}</td>
                    <td>
                      <span
                        className={`badge ${
                          item.status === "Quitado"
                            ? "badge-pago"
                            : item.status === "Em Atraso"
                            ? "badge-atrasado"
                            : ""
                        }`}
                      >
                        {item.status}
                      </span>
                    </td>
                    <td>
                      <button
                        type="button"
                        className="btn-danger"
                        onClick={() => onRemoverImovel(item.id)}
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