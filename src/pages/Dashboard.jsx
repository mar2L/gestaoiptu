function formatarMoeda(valor) {
  return Number(valor || 0).toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });
}

export default function Dashboard({
  modoVisual,
  usarSupabase,
  imoveis = [],
  lancamentos = [],
}) {
  const totalImoveis = imoveis.length;
  const valorTotalAnual = imoveis.reduce(
    (acc, item) => acc + (Number(item.valor_anual) || 0),
    0
  );
  const imoveisQuitados = imoveis.filter(
    (item) => item.status === "Quitado"
  ).length;
  const imoveisPendentesOuAtrasados = imoveis.filter(
    (item) => item.status !== "Quitado"
  ).length;

  const fonteTexto = usarSupabase
    ? "ligado ao Supabase"
    : modoVisual
    ? "Modo Visual (guardado no navegador)"
    : "dados locais";

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Painel de Gestão de IPTU</h1>
          <p>
            Acompanhamento em tempo real dos imóveis, carnês e pagamentos (
            {fonteTexto})
          </p>
        </div>
      </div>

      <div className="grid-cards">
        <div className="card">
          <div className="stat-label">Imóveis Cadastrados</div>
          <div className="stat-value">{totalImoveis}</div>
          <div className="stat-hint">Atualiza ao adicionar ou remover</div>
        </div>

        <div className="card">
          <div className="stat-label">Total IPTU Anual</div>
          <div className="stat-value">{formatarMoeda(valorTotalAnual)}</div>
          <div className="stat-hint">Soma dos carnês cadastrados</div>
        </div>

        <div className="card">
          <div className="stat-label">Imóveis Quitados</div>
          <div className="stat-value">{imoveisQuitados}</div>
          <div className="stat-hint">Sem pendências no exercício</div>
        </div>

        <div className="card">
          <div className="stat-label">Pendentes / Em Atraso</div>
          <div className="stat-value">{imoveisPendentesOuAtrasados}</div>
          <div className="stat-hint">Aguardando baixa de pagamento</div>
        </div>
      </div>

      <div className="card">
        <h2 style={{ fontSize: "1.15rem", marginBottom: "14px" }}>
          Últimos Lançamentos & Guias ({lancamentos.length})
        </h2>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Quando</th>
                <th>Inscrição / Imóvel</th>
                <th>Referência</th>
                <th>Valor</th>
                <th>Situação</th>
              </tr>
            </thead>
            <tbody>
              {lancamentos.length === 0 ? (
                <tr>
                  <td colSpan={5} style={{ color: "var(--muted)" }}>
                    Nenhum lançamento registado ainda. Vá a{" "}
                    <strong>Lançamentos</strong> para adicionar.
                  </td>
                </tr>
              ) : (
                lancamentos.slice(0, 6).map((item) => (
                  <tr key={item.id}>
                    <td>
                      <strong>{item.data_label || "Hoje"}</strong>
                    </td>
                    <td>{item.inscricao}</td>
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