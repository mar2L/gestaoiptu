import { useEffect, useState } from "react";
import { supabase } from "./lib/supabase";
import Login from "./pages/Login";
import Dashboard from "./pages/Dashboard";
import Imoveis from "./pages/Imoveis";
import Lancamentos from "./pages/Lancamentos";

const VISUAL_MODE_KEY = "gestao_iptu_modo_visual";
const IMOVEIS_STORAGE_KEY = "gestao_iptu_imoveis_v1";
const LANCAMENTOS_STORAGE_KEY = "gestao_iptu_lancamentos_v1";

const IMOVEIS_INICIAIS = [
  {
    id: 1,
    inscricao: "01.04.122.0089",
    endereco: "Rua das Acácias, 240 — Centro",
    proprietario: "Mariana Costa",
    valor_anual: 1850,
    status: "Quitado",
  },
  {
    id: 2,
    inscricao: "02.11.045.0312",
    endereco: "Av. Brasil, 1090, Ap 402 — Jardim",
    proprietario: "Ricardo Ferreira",
    valor_anual: 2420,
    status: "Pendente",
  },
  {
    id: 3,
    inscricao: "03.08.310.0017",
    endereco: "Rua São Jorge, 88 — Vila Nova",
    proprietario: "Construtora Horizonte Ltda",
    valor_anual: 4190,
    status: "Em Atraso",
  },
];

const LANCAMENTOS_INICIAIS = [
  {
    id: 1,
    inscricao: "01.04.122.0089",
    referencia: "Cota Única 2026",
    valor: 1850,
    situacao: "Pago",
    data_label: "Hoje",
  },
  {
    id: 2,
    inscricao: "02.11.045.0312",
    referencia: "Parcela 01/10",
    valor: 242,
    situacao: "Aberto",
    data_label: "Hoje",
  },
];

function lerStorage(chave, fallback) {
  try {
    const bruto = localStorage.getItem(chave);
    if (!bruto) return fallback;
    const parsed = JSON.parse(bruto);
    return Array.isArray(parsed) ? parsed : fallback;
  } catch {
    return fallback;
  }
}

function salvarStorage(chave, valor) {
  try {
    localStorage.setItem(chave, JSON.stringify(valor));
  } catch {
    // ignora erro de storage
  }
}

export default function App() {
  const [session, setSession] = useState(null);
  const [checkingAuth, setCheckingAuth] = useState(true);

  const [modoVisual, setModoVisual] = useState(() => {
    try {
      return localStorage.getItem(VISUAL_MODE_KEY) === "true";
    } catch {
      return false;
    }
  });

  const [abaAtiva, setAbaAtiva] = useState("dashboard");
  const [imoveis, setImoveis] = useState(() =>
    lerStorage(IMOVEIS_STORAGE_KEY, IMOVEIS_INICIAIS)
  );
  const [lancamentos, setLancamentos] = useState(() =>
    lerStorage(LANCAMENTOS_STORAGE_KEY, LANCAMENTOS_INICIAIS)
  );
  const [carregandoDados, setCarregandoDados] = useState(false);

  const usarSupabase = Boolean(session && !modoVisual && supabase);

  useEffect(() => {
    let ativo = true;

    if (!supabase) {
      setCheckingAuth(false);
      return;
    }

    async function verificarSessao() {
      try {
        const { data, error } = await supabase.auth.getSession();
        if (error) throw error;
        if (ativo) {
          setSession(data?.session ?? null);
        }
      } catch (error) {
        console.error("Erro ao verificar sessão:", error);
      } finally {
        if (ativo) setCheckingAuth(false);
      }
    }

    verificarSessao();

    const { data: listener } = supabase.auth.onAuthStateChange(
      (_event, novaSessao) => {
        if (ativo) {
          setSession(novaSessao ?? null);
        }
      }
    );

    return () => {
      ativo = false;
      listener?.subscription?.unsubscribe();
    };
  }, []);

  useEffect(() => {
    if (!session && !modoVisual) return;

    let ativo = true;

    async function carregarDados() {
      if (!usarSupabase) {
        setImoveis(lerStorage(IMOVEIS_STORAGE_KEY, IMOVEIS_INICIAIS));
        setLancamentos(
          lerStorage(LANCAMENTOS_STORAGE_KEY, LANCAMENTOS_INICIAIS)
        );
        return;
      }

      setCarregandoDados(true);
      try {
        const [resImoveis, resLancamentos] = await Promise.all([
          supabase
            .from("imoveis")
            .select("id, inscricao, endereco, proprietario, valor_anual, status")
            .order("id", { ascending: false }),
          supabase
            .from("lancamentos_iptu")
            .select("id, inscricao, referencia, valor, situacao, data_label")
            .order("id", { ascending: false }),
        ]);

        if (resImoveis.error) throw resImoveis.error;
        if (resLancamentos.error) throw resLancamentos.error;

        if (ativo) {
          setImoveis(resImoveis.data ?? []);
          setLancamentos(resLancamentos.data ?? []);
        }
      } catch (error) {
        console.error("Erro ao carregar dados do Supabase:", error);
      } finally {
        if (ativo) setCarregandoDados(false);
      }
    }

    carregarDados();

    return () => {
      ativo = false;
    };
  }, [session, modoVisual, usarSupabase]);

  async function adicionarImovel({
    inscricao,
    endereco,
    proprietario,
    valor_anual,
    status,
  }) {
    const novoItem = {
      id: Date.now(),
      inscricao: inscricao.trim(),
      endereco: endereco.trim(),
      proprietario: proprietario.trim() || "Contribuinte",
      valor_anual: Number(valor_anual) || 0,
      status: status || "Pendente",
    };

    if (usarSupabase) {
      const { data, error } = await supabase
        .from("imoveis")
        .insert({
          inscricao: novoItem.inscricao,
          endereco: novoItem.endereco,
          proprietario: novoItem.proprietario,
          valor_anual: novoItem.valor_anual,
          status: novoItem.status,
        })
        .select("id, inscricao, endereco, proprietario, valor_anual, status")
        .single();

      if (error) {
        console.error("Erro ao guardar imóvel:", error);
        return;
      }

      setImoveis((prev) => [data, ...prev]);
      return;
    }

    setImoveis((prev) => {
      const atualizado = [novoItem, ...prev];
      salvarStorage(IMOVEIS_STORAGE_KEY, atualizado);
      return atualizado;
    });
  }

  async function removerImovel(id) {
    if (usarSupabase) {
      const { error } = await supabase.from("imoveis").delete().eq("id", id);
      if (error) {
        console.error("Erro ao remover imóvel:", error);
        return;
      }
      setImoveis((prev) => prev.filter((item) => item.id !== id));
      return;
    }

    setImoveis((prev) => {
      const atualizado = prev.filter((item) => item.id !== id);
      salvarStorage(IMOVEIS_STORAGE_KEY, atualizado);
      return atualizado;
    });
  }

  async function registrarLancamento({
    inscricao,
    referencia,
    valor,
    situacao,
  }) {
    const inscricaoLimpa = inscricao.trim();
    const novoLancamento = {
      id: Date.now(),
      inscricao: inscricaoLimpa,
      referencia: referencia.trim() || "Parcela IPTU",
      valor: Number(valor) || 0,
      situacao: situacao || "Pago",
      data_label: "Agora",
    };

    const novoStatusImovel =
      situacao === "Pago"
        ? "Quitado"
        : situacao === "Atrasado"
        ? "Em Atraso"
        : "Pendente";

    if (usarSupabase) {
      const { data, error } = await supabase
        .from("lancamentos_iptu")
        .insert({
          inscricao: novoLancamento.inscricao,
          referencia: novoLancamento.referencia,
          valor: novoLancamento.valor,
          situacao: novoLancamento.situacao,
          data_label: novoLancamento.data_label,
        })
        .select("id, inscricao, referencia, valor, situacao, data_label")
        .single();

      if (error) {
        console.error("Erro ao registar lançamento:", error);
        return;
      }

      setLancamentos((prev) => [data, ...prev]);

      const alvo = imoveis.find(
        (item) =>
          item.inscricao.toLowerCase() === inscricaoLimpa.toLowerCase()
      );
      if (alvo) {
        await supabase
          .from("imoveis")
          .update({ status: novoStatusImovel })
          .eq("id", alvo.id);

        setImoveis((prev) =>
          prev.map((item) =>
            item.id === alvo.id ? { ...item, status: novoStatusImovel } : item
          )
        );
      }
      return;
    }

    setLancamentos((prev) => {
      const atualizado = [novoLancamento, ...prev];
      salvarStorage(LANCAMENTOS_STORAGE_KEY, atualizado);
      return atualizado;
    });

    setImoveis((prev) => {
      const atualizado = prev.map((item) =>
        item.inscricao.toLowerCase() === inscricaoLimpa.toLowerCase()
          ? { ...item, status: novoStatusImovel }
          : item
      );
      salvarStorage(IMOVEIS_STORAGE_KEY, atualizado);
      return atualizado;
    });
  }

  async function removerLancamento(id) {
    if (usarSupabase) {
      const { error } = await supabase
        .from("lancamentos_iptu")
        .delete()
        .eq("id", id);
      if (error) {
        console.error("Erro ao remover lançamento:", error);
        return;
      }
      setLancamentos((prev) => prev.filter((item) => item.id !== id));
      return;
    }

    setLancamentos((prev) => {
      const atualizado = prev.filter((item) => item.id !== id);
      salvarStorage(LANCAMENTOS_STORAGE_KEY, atualizado);
      return atualizado;
    });
  }

  function ativarModoVisual() {
    try {
      localStorage.setItem(VISUAL_MODE_KEY, "true");
    } catch {
      // ignora erro de storage
    }
    setModoVisual(true);
  }

  async function sair() {
    try {
      localStorage.removeItem(VISUAL_MODE_KEY);
    } catch {
      // ignora erro de storage
    }
    setModoVisual(false);

    if (supabase && session) {
      await supabase.auth.signOut();
    }
    setSession(null);
  }

  if (checkingAuth) {
    return <div className="loading-screen">A carregar sistema IPTU...</div>;
  }

  if (!session && !modoVisual) {
    return <Login onEntrarModoVisual={ativarModoVisual} />;
  }

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div>
          <div className="brand">
            <div className="brand-badge">IPTU</div>
            <div>
              <div className="brand-title">Gestão IPTU</div>
              <div className="brand-sub">Imóveis & Tributos</div>
            </div>
          </div>

          <nav className="nav-list">
            <button
              className={`nav-btn ${abaAtiva === "dashboard" ? "active" : ""}`}
              onClick={() => setAbaAtiva("dashboard")}
            >
              Painel Geral
            </button>
            <button
              className={`nav-btn ${abaAtiva === "imoveis" ? "active" : ""}`}
              onClick={() => setAbaAtiva("imoveis")}
            >
              Imóveis
            </button>
            <button
              className={`nav-btn ${
                abaAtiva === "lancamentos" ? "active" : ""
              }`}
              onClick={() => setAbaAtiva("lancamentos")}
            >
              Lançamentos
            </button>
          </nav>
        </div>

        <div className="sidebar-footer">
          <div className="mode-pill">
            {modoVisual
              ? "Modo Visual Ativo"
              : usarSupabase
              ? session?.user?.email
              : "Sem .env (Modo Local)"}
          </div>
          <button className="logout-btn" onClick={sair}>
            Terminar sessão
          </button>
        </div>
      </aside>

      <main className="main-area">
        {carregandoDados && (
          <div
            style={{
              marginBottom: "14px",
              fontSize: "0.85rem",
              fontWeight: 600,
              color: "var(--primary-dark)",
            }}
          >
            A sincronizar dados com o Supabase...
          </div>
        )}

        {abaAtiva === "dashboard" && (
          <Dashboard
            modoVisual={modoVisual}
            usarSupabase={usarSupabase}
            imoveis={imoveis}
            lancamentos={lancamentos}
          />
        )}
        {abaAtiva === "imoveis" && (
          <Imoveis
            imoveis={imoveis}
            onAdicionarImovel={adicionarImovel}
            onRemoverImovel={removerImovel}
          />
        )}
        {abaAtiva === "lancamentos" && (
          <Lancamentos
            imoveis={imoveis}
            lancamentos={lancamentos}
            onRegistrarLancamento={registrarLancamento}
            onRemoverLancamento={removerLancamento}
          />
        )}
      </main>
    </div>
  );
}