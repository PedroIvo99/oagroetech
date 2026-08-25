import { useState, useEffect, useCallback, useRef } from "react";
import {
  Sprout, Home, ClipboardList, UserCheck, Settings, ChevronLeft, Plus, Check, X, Trash2,
  Paperclip, RotateCw, Users2, Camera, AlertTriangle, Clock, CheckCircle2,
  ArrowUpRight, ArrowDownRight, Image as ImageIcon, Wallet,
  Syringe, Wheat, Truck, Pill, Receipt, Scale, Dna, Baby, FileText, TrendingUp, TrendingDown, Link2,
} from "lucide-react";

// Compatibilidade com hospedagens comuns: substitui o appStorage do ambiente original.
const appStorage = {
  async get(key) {
    const value = window.localStorage.getItem(key);
    return value === null ? null : { value };
  },
  async set(key, value) {
    window.localStorage.setItem(key, value);
    return { value };
  },
  async delete(key) {
    window.localStorage.removeItem(key);
  },
};

// ---------- storage keys ----------
const K_SOCIOS = "agro-tech-socios";
const K_OPERACOES = "agro-tech-operacoes-v2";
const K_PAGAMENTOS = "agro-tech-pagamentos-v2";
const K_MEU_NOME = "agro-tech-meu-nome";

const DEFAULT_SOCIOS = ["Pedro", "Anderson", "Rubens", "Lucas", "Henrique", "Rafael"];

const DEFAULT_OP = {
  id: "op-1",
  tipo: "compra",
  animalNome: "Cachimbada",
  animalRegistro: "TVCA 817",
  dataOperacao: "2026-08-15",
  valorLote: 25500,
  valorEntrada: 850,
  valorComissao: 2040,
  qtdParcelas: 29,
  valorParcela: 850,
  socios: DEFAULT_SOCIOS,
  modoRateio: "rotativo",
  observacoes:
    "Fêmea parida e inseminada Tabapuã PO, arrematada no 4º Leilão Tabapuã da Recanto. Entrada dividida entre todos; comissão controlada separadamente; da 2ª parcela em diante, rodízio entre os sócios pagando a parcela cheia.",
  despesas: [],
  eventos: [],
  vendaDeId: null,
};

// ---------- Identidade visual: terra, madeira, couro e tecnologia ----------
const C = {
  bg: "#f1e8dc",          // areia clara / terra seca
  surface: "#fffdf9",
  surfaceSoft: "#fbf5ed",
  ink: "#2d211a",          // espresso profundo
  inkSoft: "rgba(45,33,26,0.64)",
  inkFaint: "rgba(45,33,26,0.15)",
  green: "#596b3f",         // pequeno acento de campo
  greenDark: "#39482b",
  greenSoft: "rgba(89,107,63,0.12)",
  leather: "#795033",       // couro / madeira
  leatherSoft: "rgba(121,80,51,0.14)",
  tech: "#a25f3d",          // terracota tecnológico
  techSoft: "rgba(162,95,61,0.12)",
  gold: "#a8752f",          // latão / palha
  goldSoft: "rgba(168,117,47,0.15)",
  red: "#a4402e",           // alerta queimado
  redSoft: "rgba(164,64,46,0.12)",
  track: "#e4d6c6",
};
const FONT_BODY = "'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif";
const FONT_DISPLAY = "'Zilla Slab', Georgia, 'Iowan Old Style', serif";
const monoStyle = { fontFamily: "'IBM Plex Mono', 'SF Mono', Menlo, monospace" };
const displayStyle = { fontFamily: FONT_DISPLAY };

const PEOPLE_COLORS = ["#795033", "#a25f3d", "#596b3f", "#9a6a42", "#a4402e", "#6d4933", "#7f684f", "#a8752f"];
function colorFor(name, allNames) {
  const idx = Math.max(0, allNames.indexOf(name));
  return PEOPLE_COLORS[idx % PEOPLE_COLORS.length];
}
function currency(v) {
  return (Number(v) || 0).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}
function initials(name) {
  return (name || "").trim().slice(0, 2).toUpperCase();
}
function todayMidnight() {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d;
}
function addMonths(dateStr, n) {
  const d = new Date(dateStr + "T12:00:00");
  d.setMonth(d.getMonth() + n);
  return d;
}
function formatDate(d) {
  return d.toLocaleDateString("pt-BR");
}
function formatMonthYear(d) {
  return d.toLocaleDateString("pt-BR", { month: "short", year: "2-digit" }).replace(".", "");
}
function sanitize(s) {
  return (s || "").replace(/[^a-zA-Z0-9]/g, "") || "x";
}
function imgAnimalKey(opId) { return `img-animal-${sanitize(opId)}`; }
function imgCompKey(opId, itemKey, socio) { return `img-comp-${sanitize(opId)}-${sanitize(itemKey)}-${sanitize(socio)}`; }
function imgDespesaKey(opId, despesaId) { return `img-desp-${sanitize(opId)}-${sanitize(despesaId)}`; }
function imgEventoKey(opId, eventoId) { return `img-evt-${sanitize(opId)}-${sanitize(eventoId)}`; }
function isPago(entry) {
  if (!entry) return false;
  if (entry === true) return true;
  return !!entry.pago;
}
function hasComprovante(entry) {
  return !!(entry && typeof entry === "object" && entry.comprovante);
}
function compressImage(file, maxDim = 900, quality = 0.6) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new Image();
      img.onload = () => {
        let { width, height } = img;
        if (width > maxDim || height > maxDim) {
          if (width > height) { height = Math.round(height * (maxDim / width)); width = maxDim; }
          else { width = Math.round(width * (maxDim / height)); height = maxDim; }
        }
        const canvas = document.createElement("canvas");
        canvas.width = width; canvas.height = height;
        const ctx = canvas.getContext("2d");
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL("image/jpeg", quality));
      };
      img.onerror = () => reject(new Error("Não foi possível ler a imagem"));
      img.src = e.target.result;
    };
    reader.onerror = () => reject(new Error("Não foi possível ler o arquivo"));
    reader.readAsDataURL(file);
  });
}

const labelStyle = { fontSize: 11, letterSpacing: "0.12em", textTransform: "uppercase", color: C.leather, fontWeight: 700, ...monoStyle };

function SectionLabel({ children, right }) {
  return (
    <div style={{ marginBottom: 8 }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <span style={labelStyle}>{children}</span>
        {right}
      </div>
      <div style={{ marginTop: 5, display: "flex", flexDirection: "column", gap: 2 }}>
        <div style={{ height: 1, backgroundColor: `${C.leather}55` }} />
        <div style={{ height: 1, backgroundColor: `${C.leather}22`, width: "60%" }} />
      </div>
    </div>
  );
}

const CATEGORIAS_DESPESA = [
  { id: "veterinario", label: "Veterinário", Icon: Syringe },
  { id: "alimentacao", label: "Alimentação", Icon: Wheat },
  { id: "transporte", label: "Transporte", Icon: Truck },
  { id: "medicamento", label: "Medicamento", Icon: Pill },
  { id: "outro", label: "Outro", Icon: Receipt },
];
function categoriaInfo(id) { return CATEGORIAS_DESPESA.find((c) => c.id === id) || CATEGORIAS_DESPESA[4]; }

const TIPOS_EVENTO = [
  { id: "peso", label: "Pesagem", Icon: Scale },
  { id: "vacina", label: "Vacina", Icon: Syringe },
  { id: "inseminacao", label: "Inseminação", Icon: Dna },
  { id: "nascimento", label: "Nascimento", Icon: Baby },
  { id: "foto", label: "Foto / registro", Icon: Camera },
  { id: "outro", label: "Outro", Icon: FileText },
];
function tipoEventoInfo(id) { return TIPOS_EVENTO.find((t) => t.id === id) || TIPOS_EVENTO[5]; }

// build payable/receivable items + who-owes-what for an operação
function buildEncargos(op) {
  const nSocios = op.socios.length || 1;
  const items = [];
  if (op.valorEntrada > 0) {
    items.push({ key: "entrada", label: "Entrada", valor: op.valorEntrada, data: new Date(op.dataOperacao + "T12:00:00"), dividido: true });
  }
  if (op.tipo === "compra" && op.valorComissao > 0) {
    items.push({ key: "comissao", label: "Comissão", valor: op.valorComissao, data: new Date(op.dataOperacao + "T12:00:00"), dividido: true, isComissao: true });
  }
  for (let i = 1; i <= op.qtdParcelas; i++) {
    const d = addMonths(op.dataOperacao, i);
    items.push({ key: `p${i}`, label: `Parcela ${i} · ${formatMonthYear(d)}`, valor: op.valorParcela, data: d, dividido: op.modoRateio === "dividido", rotIdx: i });
  }
  const encargos = [];
  items.forEach((it) => {
    if (it.dividido) {
      const per = it.valor / nSocios;
      op.socios.forEach((s) => encargos.push({ ...it, socio: s, valorPessoa: per }));
    } else {
      const responsavel = op.socios[(it.rotIdx - 1) % nSocios];
      encargos.push({ ...it, socio: responsavel, valorPessoa: it.valor });
    }
  });
  return { items, encargos };
}
function opTotals(op, pagamentos) {
  const { items, encargos } = buildEncargos(op);
  const total = items.reduce((a, it) => a + it.valor, 0);
  let pago = 0;
  encargos.forEach((e) => { if (isPago(pagamentos[op.id]?.[e.key]?.[e.socio])) pago += e.valorPessoa; });
  return { items, encargos, total, pago, restante: total - pago };
}
function despesasTotal(op) {
  return (op.despesas || []).reduce((a, d) => a + (Number(d.valor) || 0), 0);
}
function rentabilidade(vendaOp, compraOp, pagamentos) {
  const receitaBruta = opTotals(vendaOp, pagamentos).total;
  const despVenda = despesasTotal(vendaOp);
  const receitaLiquida = receitaBruta - despVenda;
  const custoCompra = opTotals(compraOp, pagamentos).total + despesasTotal(compraOp);
  const lucro = receitaLiquida - custoCompra;
  const margem = custoCompra ? (lucro / custoCompra) * 100 : null;
  return { receitaBruta, despVenda, receitaLiquida, custoCompra, lucro, margem };
}

function globalStats(operacoes, pagamentos) {
  const now = todayMidnight();
  const curMonth = now.getMonth(), curYear = now.getFullYear();
  let aPagarMes = 0, aReceberMes = 0, pendCompra = 0, pendVenda = 0, atrasCompra = 0, atrasVenda = 0, operacoesAtivas = 0;
  operacoes.forEach((op) => {
    const { encargos, total, pago } = opTotals(op, pagamentos);
    encargos.forEach((e) => {
      const entry = pagamentos[op.id]?.[e.key]?.[e.socio];
      const pagou = isPago(entry);
      const atrasado = !pagou && e.data < now;
      const dueThisMonth = e.data.getMonth() === curMonth && e.data.getFullYear() === curYear;
      if (op.tipo === "compra") {
        if (!pagou && dueThisMonth) aPagarMes += e.valorPessoa;
        if (!pagou && !atrasado) pendCompra++;
        if (atrasado) atrasCompra++;
      } else {
        if (!pagou && dueThisMonth) aReceberMes += e.valorPessoa;
        if (!pagou && !atrasado) pendVenda++;
        if (atrasado) atrasVenda++;
      }
    });
    if (total - pago > 0.5) operacoesAtivas++;
  });
  return { aPagarMes, aReceberMes, pendCompra, pendVenda, atrasCompra, atrasVenda, operacoesAtivas };
}

// ---------- shared UI bits ----------
function GoogleFonts() {
  return (
    <style>{`@import url('https://fonts.googleapis.com/css2?family=Zilla+Slab:wght@500;600;700&family=Inter:wght@400;500;600;700;800&family=IBM+Plex+Mono:wght@500;600&display=swap');`}</style>
  );
}

function BrandStamp({ size = 34 }) {
  return (
    <div style={{
      width: size, height: size, borderRadius: "9999px", flexShrink: 0,
      border: `2px solid ${C.leather}`, boxShadow: `0 0 0 3px ${C.leather}22`,
      background: `radial-gradient(circle at 32% 28%, ${C.green}, ${C.greenDark})`,
      display: "flex", alignItems: "center", justifyContent: "center", transform: "rotate(-7deg)",
    }}>
      <img src={`${import.meta.env.BASE_URL}logo-agroetech.png`} alt="Agro é Tech" style={{ width: "100%", height: "100%", objectFit: "cover", borderRadius: "9999px" }} />
    </div>
  );
}
function Logo() {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
      <BrandStamp size={30} />
      <span style={{ fontWeight: 700, fontSize: 17, letterSpacing: "-0.01em", ...displayStyle }}>
        Agro <span style={{ color: C.tech }}>é</span> Tech
      </span>
    </div>
  );
}
function StatusPill({ status, tipo }) {
  const map = {
    pago: { label: tipo === "compra" ? "Pago" : "Recebido", bg: C.greenSoft, color: C.green, Icon: CheckCircle2 },
    pendente: { label: "Pendente", bg: C.goldSoft, color: C.gold, Icon: Clock },
    atrasado: { label: "Atrasado", bg: C.redSoft, color: C.red, Icon: AlertTriangle },
  };
  const s = map[status];
  return (
    <span style={{ display: "inline-flex", alignItems: "center", gap: 4, padding: "3px 8px", borderRadius: 9999, backgroundColor: s.bg, color: s.color, fontSize: 11, fontWeight: 700 }}>
      <s.Icon size={11} /> {s.label}
    </span>
  );
}
function Avatar({ name, list, size = 24 }) {
  return (
    <span style={{ width: size, height: size, borderRadius: "9999px", display: "flex", alignItems: "center", justifyContent: "center", fontSize: size * 0.4, fontWeight: 700, color: "white", backgroundColor: colorFor(name, list), flexShrink: 0 }}>
      {initials(name)}
    </span>
  );
}
function Card({ children, style, onClick }) {
  return (
    <div onClick={onClick} style={{ backgroundColor: C.surface, border: `1px solid ${C.inkFaint}`, borderRadius: 16, padding: 16, cursor: onClick ? "pointer" : "default", boxShadow: "0 1px 2px rgba(37,35,29,0.05)", ...style }}>
      {children}
    </div>
  );
}
function PrimaryButton({ children, onClick, style, disabled }) {
  return (
    <button onClick={onClick} disabled={disabled} style={{ padding: "10px 0", borderRadius: 9999, backgroundColor: C.green, color: "white", fontSize: 14, fontWeight: 700, border: "none", cursor: disabled ? "default" : "pointer", opacity: disabled ? 0.6 : 1, ...style }}>
      {children}
    </button>
  );
}
function GhostButton({ children, onClick, style }) {
  return (
    <button onClick={onClick} style={{ padding: "10px 0", borderRadius: 9999, border: `2px solid ${C.inkFaint}`, fontSize: 14, fontWeight: 700, backgroundColor: "transparent", cursor: "pointer", color: C.ink, ...style }}>
      {children}
    </button>
  );
}

// =========================================================
export default function App() {
  const [socios, setSocios] = useState(DEFAULT_SOCIOS);
  const [operacoes, setOperacoes] = useState([DEFAULT_OP]);
  const [pagamentos, setPagamentos] = useState({});
  const [meuNome, setMeuNome] = useState(null);
  const [loaded, setLoaded] = useState(false);
  const [storageOk, setStorageOk] = useState(true);

  const [tab, setTab] = useState("home");
  const [view, setView] = useState("tab");
  const [activeOpId, setActiveOpId] = useState(null);
  const [editingOp, setEditingOp] = useState(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let cancelled = false;
    async function safeGet(key, shared) {
      try { const r = await appStorage.get(key, shared); return r ? r.value : null; }
      catch (e) { return null; }
    }
    async function safeSet(key, value, shared) {
      try { await appStorage.set(key, value, shared); }
      catch (e) { if (!cancelled) setStorageOk(false); }
    }
    (async () => {
      const hasStorage = typeof window !== "undefined" && !!appStorage;
      if (!hasStorage) { setStorageOk(false); setLoaded(true); return; }

      const sVal = await safeGet(K_SOCIOS, true);
      if (sVal) { try { if (!cancelled) setSocios(JSON.parse(sVal)); } catch (e) {} }
      else await safeSet(K_SOCIOS, JSON.stringify(DEFAULT_SOCIOS), true);

      const oVal = await safeGet(K_OPERACOES, true);
      if (oVal) { try { if (!cancelled) setOperacoes(JSON.parse(oVal)); } catch (e) {} }
      else await safeSet(K_OPERACOES, JSON.stringify([DEFAULT_OP]), true);

      const pVal = await safeGet(K_PAGAMENTOS, true);
      if (pVal) { try { if (!cancelled) setPagamentos(JSON.parse(pVal)); } catch (e) {} }

      const nVal = await safeGet(K_MEU_NOME, false);
      if (nVal) { try { if (!cancelled) setMeuNome(JSON.parse(nVal)); } catch (e) {} }

      if (!cancelled) setLoaded(true);
    })();
    return () => { cancelled = true; };
  }, []);

  const persistSocios = useCallback(async (next) => {
    setSocios(next);
    try { await appStorage.set(K_SOCIOS, JSON.stringify(next), true); } catch (e) {}
  }, []);
  const persistOperacoes = useCallback(async (next) => {
    setOperacoes(next);
    try { await appStorage.set(K_OPERACOES, JSON.stringify(next), true); } catch (e) {}
  }, []);
  const persistPagamentos = useCallback(async (next) => {
    setPagamentos(next);
    setSaving(true);
    try { await appStorage.set(K_PAGAMENTOS, JSON.stringify(next), true); } catch (e) {}
    setSaving(false);
  }, []);
  const persistMeuNome = useCallback(async (nome) => {
    setMeuNome(nome);
    try { await appStorage.set(K_MEU_NOME, JSON.stringify(nome), false); } catch (e) {}
  }, []);

  function updateOp(updated) {
    persistOperacoes(operacoes.map((o) => (o.id === updated.id ? updated : o)));
  }

  async function attachComprovante(opId, itemKey, socio, dataURL) {
    try { await appStorage.set(imgCompKey(opId, itemKey, socio), dataURL, true); } catch (e) {}
    const next = JSON.parse(JSON.stringify(pagamentos));
    if (!next[opId]) next[opId] = {};
    if (!next[opId][itemKey]) next[opId][itemKey] = {};
    next[opId][itemKey][socio] = { pago: true, comprovante: true, data: new Date().toISOString() };
    persistPagamentos(next);
  }
  async function marcarSemComprovante(opId, itemKey, socio) {
    const next = JSON.parse(JSON.stringify(pagamentos));
    if (!next[opId]) next[opId] = {};
    if (!next[opId][itemKey]) next[opId][itemKey] = {};
    next[opId][itemKey][socio] = { pago: true, comprovante: false, data: new Date().toISOString() };
    persistPagamentos(next);
  }
  async function removerPagamento(opId, itemKey, socio) {
    try { await appStorage.delete(imgCompKey(opId, itemKey, socio), true); } catch (e) {}
    const next = JSON.parse(JSON.stringify(pagamentos));
    if (next[opId] && next[opId][itemKey]) next[opId][itemKey][socio] = { pago: false, comprovante: false };
    persistPagamentos(next);
  }
  function deleteOp(id) {
    persistOperacoes(operacoes.filter((o) => o.id !== id));
    const next = { ...pagamentos };
    delete next[id];
    persistPagamentos(next);
  }

  function goTab(t) { setTab(t); setView("tab"); }
  function openOp(id) { setActiveOpId(id); setView("detalhe"); }
  function openNewOp() { setEditingOp(null); setView("form"); }
  function openEditOp(op) { setEditingOp(op); setView("form"); }
  function back() { setView("tab"); }

  if (!loaded) {
    return (
      <div style={{ minHeight: "100vh", backgroundColor: C.bg, display: "flex", alignItems: "center", justifyContent: "center", fontFamily: FONT_BODY }}>
        <GoogleFonts />
        <Logo />
      </div>
    );
  }

  const activeOp = operacoes.find((o) => o.id === activeOpId);
  const showBottomNav = view === "tab";
  const title =
    view === "detalhe" ? (activeOp?.animalNome || "Operação") :
    view === "form" ? (editingOp ? "Editar operação" : "Nova operação") :
    view === "socios" ? "Sócios" :
    view === "identidade" ? "Quem é você?" :
    tab === "home" ? "Início" : tab === "operacoes" ? "Operações" : "Minhas obrigações";

  return (
    <div style={{ minHeight: "100vh", backgroundColor: C.bg, color: C.ink, fontFamily: FONT_BODY }}>
      <GoogleFonts />
      <div style={{ borderBottom: `1px solid ${C.inkFaint}`, backgroundColor: C.surface, position: "sticky", top: 0, zIndex: 10 }}>
        <div style={{ maxWidth: 480, margin: "0 auto", padding: "12px 16px", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            {view !== "tab" && (
              <button onClick={back} style={{ padding: 4, marginLeft: -4, color: C.green, background: "none", border: "none", cursor: "pointer" }}>
                <ChevronLeft size={22} />
              </button>
            )}
            <div>
              {view === "tab" ? <Logo /> : <div style={labelStyle}>Agro é Tech</div>}
              <h1 style={{ fontSize: 19, fontWeight: 600, lineHeight: 1.2, marginTop: 2, ...displayStyle }}>{title}</h1>
            </div>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
            <button onClick={() => setView("identidade")} style={{ background: "none", border: "none", cursor: "pointer", padding: 2 }} title="Quem é você">
              {meuNome ? <Avatar name={meuNome} list={socios} size={30} /> : (
                <span style={{ width: 30, height: 30, borderRadius: "9999px", border: `2px dashed ${C.inkFaint}`, display: "flex", alignItems: "center", justifyContent: "center" }}>
                  <UserCheck size={14} color={C.inkSoft} />
                </span>
              )}
            </button>
            <button onClick={() => setView("socios")} style={{ padding: 6, color: C.inkSoft, background: "none", border: "none", cursor: "pointer" }}>
              <Settings size={19} />
            </button>
          </div>
        </div>
      </div>

      <div style={{ maxWidth: 480, margin: "0 auto", padding: `0 16px ${showBottomNav ? 96 : 32}px` }}>
        {!storageOk && (
          <div style={{ marginTop: 12, padding: 10, borderRadius: 10, backgroundColor: C.redSoft, border: `1px solid ${C.red}33`, fontSize: 12, color: C.red }}>
            Não consegui salvar automaticamente agora — os dados podem se perder ao fechar. Publique o artefato para o armazenamento funcionar de forma estável.
          </div>
        )}

        {view === "tab" && tab === "home" && (
          <HomeScreen operacoes={operacoes} pagamentos={pagamentos} socios={socios} meuNome={meuNome}
            onOpenOp={openOp} onGoTab={goTab} onPickIdentity={() => setView("identidade")} />
        )}
        {view === "tab" && tab === "operacoes" && (
          <OperacoesScreen operacoes={operacoes} pagamentos={pagamentos} onOpen={openOp} onNew={openNewOp} />
        )}
        {view === "tab" && tab === "obrigacoes" && (
          <MinhasObrigacoesScreen operacoes={operacoes} pagamentos={pagamentos} socios={socios} meuNome={meuNome}
            onPickIdentity={() => setView("identidade")} onOpenOp={openOp} />
        )}
        {view === "detalhe" && activeOp && (
          <OperacaoDetail op={activeOp} operacoes={operacoes} pagamentos={pagamentos}
            onAttach={attachComprovante} onMarkSemComprovante={marcarSemComprovante} onRemove={removerPagamento}
            onUpdateOp={updateOp} onOpenOp={openOp}
            onEdit={() => openEditOp(activeOp)} onDelete={() => { deleteOp(activeOp.id); back(); }} saving={saving} />
        )}
        {view === "form" && (
          <OperacaoForm sociosGlobais={socios} initial={editingOp} comprasDisponiveis={operacoes.filter((o) => o.tipo === "compra" && o.id !== editingOp?.id)}
            onCancel={() => setView(editingOp ? "detalhe" : "tab")}
            onSave={(op) => {
              if (editingOp) persistOperacoes(operacoes.map((o) => (o.id === op.id ? op : o)));
              else persistOperacoes([...operacoes, op]);
              setActiveOpId(op.id);
              setView("detalhe");
            }} />
        )}
        {view === "socios" && <SociosManager socios={socios} onSave={persistSocios} onBack={() => setView("tab")} />}
        {view === "identidade" && (
          <IdentidadeScreen socios={socios} meuNome={meuNome} onPick={(n) => { persistMeuNome(n); setView("tab"); }} onBack={() => setView("tab")} />
        )}
      </div>

      {showBottomNav && (
        <div style={{ position: "fixed", bottom: 0, left: 0, right: 0, backgroundColor: C.surface, borderTop: `1px solid ${C.inkFaint}`, zIndex: 10 }}>
          <div style={{ maxWidth: 480, margin: "0 auto", display: "flex" }}>
            <NavButton icon={Home} label="Início" active={tab === "home"} onClick={() => goTab("home")} />
            <NavButton icon={ClipboardList} label="Operações" active={tab === "operacoes"} onClick={() => goTab("operacoes")} />
            <NavButton icon={UserCheck} label="Minhas obrigações" active={tab === "obrigacoes"} onClick={() => goTab("obrigacoes")} />
          </div>
        </div>
      )}

      {view === "tab" && tab === "operacoes" && (
        <button onClick={openNewOp} style={{ position: "fixed", bottom: 80, right: 20, backgroundColor: C.green, color: "white", borderRadius: "9999px", width: 52, height: 52, display: "flex", alignItems: "center", justifyContent: "center", border: "none", cursor: "pointer", boxShadow: "0 6px 16px rgba(37,35,29,0.28)" }}>
          <Plus size={24} />
        </button>
      )}
    </div>
  );
}

function NavButton({ icon: Icon, label, active, onClick }) {
  return (
    <button onClick={onClick} style={{ flex: 1, padding: "10px 4px 12px", display: "flex", flexDirection: "column", alignItems: "center", gap: 3, background: "none", border: "none", cursor: "pointer", color: active ? C.green : C.inkSoft }}>
      <Icon size={20} strokeWidth={active ? 2.4 : 2} />
      <span style={{ fontSize: 10, fontWeight: active ? 700 : 500, textAlign: "center", lineHeight: 1.1 }}>{label}</span>
    </button>
  );
}

// ---------- Home ----------
function HomeScreen({ operacoes, pagamentos, socios, meuNome, onOpenOp, onGoTab, onPickIdentity }) {
  const stats = globalStats(operacoes, pagamentos);
  const now = todayMidnight();
  const proximos = [];
  operacoes.forEach((op) => {
    const { encargos } = buildEncargos(op);
    encargos.forEach((e) => {
      const entry = pagamentos[op.id]?.[e.key]?.[e.socio];
      if (!isPago(entry)) proximos.push({ op, e, atrasado: e.data < now });
    });
  });
  proximos.sort((a, b) => a.e.data - b.e.data);
  const top = proximos.slice(0, 4);
  const statCardStyle = { backgroundColor: C.surface, border: `1px solid ${C.inkFaint}`, borderRadius: 14, padding: 14 };

  return (
    <div style={{ marginTop: 16 }}>
      {!meuNome && (
        <Card onClick={onPickIdentity} style={{ marginBottom: 16, backgroundColor: C.techSoft, border: `1px solid ${C.tech}33` }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <UserCheck size={20} color={C.tech} />
            <div style={{ flex: 1 }}>
              <div style={{ fontWeight: 700, fontSize: 14 }}>Quem é você?</div>
              <div style={{ fontSize: 12, color: C.inkSoft }}>Selecione seu nome para ver "Minhas obrigações"</div>
            </div>
            <ChevronLeft size={16} style={{ transform: "rotate(180deg)" }} color={C.tech} />
          </div>
        </Card>
      )}

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginBottom: 20 }}>
        <div style={statCardStyle}>
          <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 6 }}>
            <ArrowUpRight size={13} color={C.red} />
            <span style={{ ...labelStyle, color: C.tech }}>A pagar / mês</span>
          </div>
          <div style={{ fontWeight: 800, fontSize: 17, ...monoStyle }}>{currency(stats.aPagarMes)}</div>
        </div>
        <div style={statCardStyle}>
          <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 6 }}>
            <ArrowDownRight size={13} color={C.green} />
            <span style={{ ...labelStyle, color: C.tech }}>A receber / mês</span>
          </div>
          <div style={{ fontWeight: 800, fontSize: 17, color: C.green, ...monoStyle }}>{currency(stats.aReceberMes)}</div>
        </div>
        <div style={statCardStyle}>
          <div style={{ ...labelStyle, color: C.tech }}>Pagam. pendentes</div>
          <div style={{ fontWeight: 800, fontSize: 20, marginTop: 4 }}>{stats.pendCompra}</div>
        </div>
        <div style={statCardStyle}>
          <div style={{ ...labelStyle, color: C.tech }}>Receb. pendentes</div>
          <div style={{ fontWeight: 800, fontSize: 20, marginTop: 4 }}>{stats.pendVenda}</div>
        </div>
        <div style={{ ...statCardStyle, backgroundColor: stats.atrasCompra ? C.redSoft : C.surface, borderColor: stats.atrasCompra ? `${C.red}33` : C.inkFaint }}>
          <div style={{ ...labelStyle, color: stats.atrasCompra ? C.red : C.tech }}>Pagam. atrasados</div>
          <div style={{ fontWeight: 800, fontSize: 20, marginTop: 4, color: stats.atrasCompra ? C.red : C.ink }}>{stats.atrasCompra}</div>
        </div>
        <div style={{ ...statCardStyle, backgroundColor: stats.atrasVenda ? C.redSoft : C.surface, borderColor: stats.atrasVenda ? `${C.red}33` : C.inkFaint }}>
          <div style={{ ...labelStyle, color: stats.atrasVenda ? C.red : C.tech }}>Receb. atrasados</div>
          <div style={{ fontWeight: 800, fontSize: 20, marginTop: 4, color: stats.atrasVenda ? C.red : C.ink }}>{stats.atrasVenda}</div>
        </div>
        <div onClick={() => onGoTab("operacoes")} style={{ ...statCardStyle, gridColumn: "1 / span 2", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div>
            <div style={{ ...labelStyle, color: C.tech }}>Operações ativas</div>
            <div style={{ fontWeight: 800, fontSize: 20, marginTop: 4 }}>{stats.operacoesAtivas}</div>
          </div>
          <ChevronLeft size={18} color={C.inkSoft} style={{ transform: "rotate(180deg)" }} />
        </div>
      </div>

      {top.length > 0 && (
        <div>
          <SectionLabel>Próximos vencimentos</SectionLabel>
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            {top.map(({ op, e, atrasado }, i) => (
              <Card key={i} onClick={() => onOpenOp(op.id)} style={{ padding: 12 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                  <Avatar name={e.socio} list={op.socios} />
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: 13, fontWeight: 700, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{op.animalNome} · {e.label}</div>
                    <div style={{ fontSize: 11, color: C.inkSoft }}>{e.socio} · vence {formatDate(e.data)}</div>
                  </div>
                  <div style={{ textAlign: "right" }}>
                    <div style={{ fontWeight: 700, fontSize: 13, ...monoStyle }}>{currency(e.valorPessoa)}</div>
                    <StatusPill status={atrasado ? "atrasado" : "pendente"} tipo={op.tipo} />
                  </div>
                </div>
              </Card>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

// ---------- Operações (lista) ----------
function OperacoesScreen({ operacoes, pagamentos, onOpen, onNew }) {
  if (operacoes.length === 0) {
    return (
      <div style={{ marginTop: 64, textAlign: "center", color: C.inkSoft }}>
        <Sprout size={36} color={C.green} style={{ margin: "0 auto 12px" }} />
        <p style={{ marginBottom: 16 }}>Nenhuma operação cadastrada ainda.</p>
        <PrimaryButton onClick={onNew} style={{ padding: "10px 20px", display: "inline-block" }}>Cadastrar operação</PrimaryButton>
      </div>
    );
  }
  return (
    <div style={{ marginTop: 16, display: "flex", flexDirection: "column", gap: 12 }}>
      {operacoes.map((op) => {
        const { total, pago } = opTotals(op, pagamentos);
        const pct = total ? Math.round((pago / total) * 100) : 0;
        const vinculada = op.tipo === "venda" && op.vendaDeId ? operacoes.find((o) => o.id === op.vendaDeId) : null;
        return (
          <Card key={op.id} onClick={() => onOpen(op.id)}>
            <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between" }}>
              <div>
                <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 3 }}>
                  {op.tipo === "compra" ? <ArrowUpRight size={13} color={C.red} /> : <ArrowDownRight size={13} color={C.green} />}
                  <span style={{ fontSize: 10, textTransform: "uppercase", letterSpacing: "0.1em", color: op.tipo === "compra" ? C.red : C.green, fontWeight: 700, ...monoStyle }}>
                    {op.tipo === "compra" ? "Compra" : "Venda"} · {op.socios.length} sócios
                  </span>
                  {vinculada && <Link2 size={12} color={C.tech} />}
                </div>
                <div style={{ fontWeight: 700, fontSize: 17, lineHeight: 1.2, ...displayStyle }}>{op.animalNome}</div>
                <div style={{ fontSize: 11, color: C.inkSoft, ...monoStyle }}>{op.animalRegistro}</div>
              </div>
              <div style={{ ...monoStyle, fontWeight: 800, fontSize: 14 }}>{currency(total)}</div>
            </div>
            <div style={{ marginTop: 12, height: 7, borderRadius: 9999, backgroundColor: C.track, overflow: "hidden" }}>
              <div style={{ height: "100%", width: `${pct}%`, backgroundColor: C.green }} />
            </div>
            <div style={{ marginTop: 6, display: "flex", justifyContent: "space-between", fontSize: 12, color: C.inkSoft, ...monoStyle }}>
              <span>{currency(pago)} · {pct}%</span>
              <span>{currency(total - pago)} restante</span>
            </div>
          </Card>
        );
      })}
    </div>
  );
}

// ---------- Minhas obrigações ----------
function MinhasObrigacoesScreen({ operacoes, pagamentos, socios, meuNome, onPickIdentity, onOpenOp }) {
  if (!meuNome) {
    return (
      <div style={{ marginTop: 48, textAlign: "center" }}>
        <UserCheck size={32} color={C.tech} style={{ margin: "0 auto 12px" }} />
        <p style={{ color: C.inkSoft, marginBottom: 16, fontSize: 14 }}>Selecione quem você é para ver suas obrigações pessoais.</p>
        <PrimaryButton onClick={onPickIdentity} style={{ padding: "10px 20px", display: "inline-block" }}>Selecionar meu nome</PrimaryButton>
      </div>
    );
  }
  const now = todayMidnight();
  const minhas = [];
  operacoes.forEach((op) => {
    if (!op.socios.includes(meuNome)) return;
    const { encargos } = buildEncargos(op);
    encargos.forEach((e) => {
      if (e.socio !== meuNome) return;
      const entry = pagamentos[op.id]?.[e.key]?.[e.socio];
      const pagou = isPago(entry);
      minhas.push({ op, e, pagou, atrasado: !pagou && e.data < now });
    });
  });
  const pendentesAtrasados = minhas.filter((m) => !m.pagou).sort((a, b) => (b.atrasado - a.atrasado) || (a.e.data - b.e.data));
  const pagos = minhas.filter((m) => m.pagou).sort((a, b) => b.e.data - a.e.data);
  const totalDevido = pendentesAtrasados.reduce((s, m) => s + m.e.valorPessoa, 0);

  return (
    <div style={{ marginTop: 16 }}>
      <Card style={{ marginBottom: 16, backgroundColor: C.greenSoft, border: `1px solid ${C.green}33` }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <Avatar name={meuNome} list={socios} size={34} />
          <div style={{ flex: 1 }}>
            <div style={{ fontSize: 13, color: C.inkSoft }}>Em aberto</div>
            <div style={{ fontWeight: 800, fontSize: 19, color: C.green, ...monoStyle }}>{currency(totalDevido)}</div>
          </div>
        </div>
      </Card>
      {pendentesAtrasados.length === 0 && <p style={{ color: C.inkSoft, fontSize: 14, textAlign: "center", marginTop: 24 }}>Nenhuma pendência — tudo em dia!</p>}
      <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
        {pendentesAtrasados.map((m, i) => (
          <Card key={i} onClick={() => onOpenOp(m.op.id)} style={{ padding: 12 }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
              <div style={{ minWidth: 0 }}>
                <div style={{ fontSize: 13, fontWeight: 700 }}>{m.op.animalNome} · {m.e.label}</div>
                <div style={{ fontSize: 11, color: C.inkSoft }}>vence {formatDate(m.e.data)}</div>
              </div>
              <div style={{ textAlign: "right" }}>
                <div style={{ fontWeight: 700, fontSize: 13, ...monoStyle }}>{currency(m.e.valorPessoa)}</div>
                <StatusPill status={m.atrasado ? "atrasado" : "pendente"} tipo={m.op.tipo} />
              </div>
            </div>
          </Card>
        ))}
      </div>
      {pagos.length > 0 && (
        <div style={{ marginTop: 20 }}>
          <SectionLabel>Histórico ({pagos.length})</SectionLabel>
          <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
            {pagos.slice(0, 8).map((m, i) => (
              <div key={i} onClick={() => onOpenOp(m.op.id)} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "8px 12px", borderRadius: 10, backgroundColor: C.surface, border: `1px solid ${C.inkFaint}`, cursor: "pointer" }}>
                <span style={{ fontSize: 12, color: C.inkSoft }}>{m.op.animalNome} · {m.e.label}</span>
                <span style={{ fontSize: 12, fontWeight: 700, ...monoStyle }}>{currency(m.e.valorPessoa)}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

// ---------- Identidade ----------
function IdentidadeScreen({ socios, meuNome, onPick, onBack }) {
  return (
    <div style={{ marginTop: 16 }}>
      <p style={{ fontSize: 14, color: C.inkSoft, marginBottom: 16 }}>Isso é só para personalizar sua tela "Minhas obrigações" neste aparelho — não é um login com senha.</p>
      <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
        {socios.map((s) => (
          <button key={s} onClick={() => onPick(s)} style={{ display: "flex", alignItems: "center", gap: 10, padding: "12px 14px", borderRadius: 12, border: `2px solid ${meuNome === s ? C.green : C.inkFaint}`, backgroundColor: meuNome === s ? C.greenSoft : C.surface, cursor: "pointer" }}>
            <Avatar name={s} list={socios} size={30} />
            <span style={{ fontSize: 15, fontWeight: 600, flex: 1, textAlign: "left" }}>{s}</span>
            {meuNome === s && <Check size={18} color={C.green} />}
          </button>
        ))}
      </div>
    </div>
  );
}

// ---------- Detalhe da operação ----------
function OperacaoDetail({ op, operacoes, pagamentos, onAttach, onMarkSemComprovante, onRemove, onUpdateOp, onOpenOp, onEdit, onDelete, saving }) {
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [foto, setFoto] = useState(null);
  const [imagens, setImagens] = useState({});
  const [uploading, setUploading] = useState(null);
  const [lightbox, setLightbox] = useState(null);
  const fileInputRef = useRef(null);
  const pendingTarget = useRef(null);
  const now = todayMidnight();

  const { items, encargos, total, pago, restante } = opTotals(op, pagamentos);
  const pct = total ? Math.round((pago / total) * 100) : 0;

  const porSocio = {};
  op.socios.forEach((s) => (porSocio[s] = { devido: 0, pago: 0 }));
  encargos.forEach((e) => {
    if (!porSocio[e.socio]) porSocio[e.socio] = { devido: 0, pago: 0 };
    porSocio[e.socio].devido += e.valorPessoa;
    if (isPago(pagamentos[op.id]?.[e.key]?.[e.socio])) porSocio[e.socio].pago += e.valorPessoa;
  });

  const compraVinculada = op.tipo === "venda" && op.vendaDeId ? operacoes.find((o) => o.id === op.vendaDeId) : null;
  const vendaQueUsaEssaCompra = op.tipo === "compra" ? operacoes.find((o) => o.vendaDeId === op.id) : null;
  const rent = compraVinculada ? rentabilidade(op, compraVinculada, pagamentos) : null;

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const r = await appStorage.get(imgAnimalKey(op.id), true);
        if (r && r.value && !cancelled) setFoto(r.value);
      } catch (e) {}
      const toLoad = encargos.filter((e) => hasComprovante(pagamentos[op.id]?.[e.key]?.[e.socio]));
      const found = {};
      for (const e of toLoad) {
        const key = imgCompKey(op.id, e.key, e.socio);
        try { const r = await appStorage.get(key, true); if (r && r.value) found[key] = r.value; } catch (err) {}
      }
      if (!cancelled) setImagens((prev) => ({ ...prev, ...found }));
    })();
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [op.id, JSON.stringify(pagamentos[op.id] || {})]);

  function openPicker(itemKey, socio) {
    pendingTarget.current = { itemKey, socio };
    if (fileInputRef.current) fileInputRef.current.click();
  }
  async function handleFile(e) {
    const file = e.target.files && e.target.files[0];
    e.target.value = "";
    if (!file || !pendingTarget.current) return;
    const { itemKey, socio } = pendingTarget.current;
    const key = imgCompKey(op.id, itemKey, socio);
    setUploading(key);
    try {
      const dataURL = await compressImage(file);
      setImagens((prev) => ({ ...prev, [key]: dataURL }));
      await onAttach(op.id, itemKey, socio, dataURL);
    } catch (err) {}
    setUploading(null);
    pendingTarget.current = null;
  }

  const statBox = { backgroundColor: C.surface, border: `1px solid ${C.inkFaint}`, borderRadius: 12, padding: 12 };
  const comissaoItem = items.find((it) => it.key === "comissao");

  return (
    <div style={{ marginTop: 16 }}>
      <input ref={fileInputRef} type="file" accept="image/*" style={{ display: "none" }} onChange={handleFile} />
      {lightbox && (
        <div onClick={() => setLightbox(null)} style={{ position: "fixed", inset: 0, backgroundColor: "rgba(0,0,0,0.85)", zIndex: 50, display: "flex", alignItems: "center", justifyContent: "center", padding: 24 }}>
          <img src={lightbox} alt="anexo" style={{ maxWidth: "100%", maxHeight: "100%", borderRadius: 8 }} />
        </div>
      )}

      <Card style={{ marginBottom: 16, padding: 0, overflow: "hidden" }}>
        {foto ? (
          <img src={foto} alt={op.animalNome} style={{ width: "100%", height: 180, objectFit: "cover", display: "block" }} />
        ) : (
          <div style={{ width: "100%", height: 100, backgroundColor: C.greenSoft, display: "flex", alignItems: "center", justifyContent: "center" }}>
            <ImageIcon size={28} color={C.green} />
          </div>
        )}
        <div style={{ padding: 14 }}>
          <div style={{ fontWeight: 700, fontSize: 19, ...displayStyle }}>{op.animalNome}</div>
          <div style={{ fontSize: 12, color: C.inkSoft, ...monoStyle }}>Registro: {op.animalRegistro || "—"}</div>
          <div style={{ fontSize: 12, color: C.inkSoft, marginTop: 2 }}>Data: {formatDate(new Date(op.dataOperacao + "T12:00:00"))}</div>
          {vendaQueUsaEssaCompra && (
            <button onClick={() => onOpenOp(vendaQueUsaEssaCompra.id)} style={{ marginTop: 8, display: "inline-flex", alignItems: "center", gap: 5, padding: "5px 10px", borderRadius: 9999, backgroundColor: C.techSoft, border: `1px solid ${C.tech}44`, color: C.tech, fontSize: 11, fontWeight: 700, cursor: "pointer" }}>
              <Link2 size={11} /> Vendido — ver rentabilidade
            </button>
          )}
        </div>
      </Card>

      {op.observacoes && <p style={{ fontSize: 14, color: C.inkSoft, fontStyle: "italic", marginBottom: 16, lineHeight: 1.5 }}>{op.observacoes}</p>}

      {rent && (
        <Card style={{ marginBottom: 16, border: `1px solid ${C.tech}44`, backgroundColor: C.techSoft }}>
          <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 10 }}>
            <Link2 size={14} color={C.tech} />
            <span style={{ fontWeight: 700, fontSize: 13, color: C.tech }}>Rentabilidade · {compraVinculada.animalNome}</span>
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8, fontSize: 12 }}>
            <div><span style={{ color: C.inkSoft }}>Receita líquida</span><div style={{ fontWeight: 700, ...monoStyle }}>{currency(rent.receitaLiquida)}</div></div>
            <div><span style={{ color: C.inkSoft }}>Custo total</span><div style={{ fontWeight: 700, ...monoStyle }}>{currency(rent.custoCompra)}</div></div>
          </div>
          <div style={{ marginTop: 10, paddingTop: 10, borderTop: `1px solid ${C.tech}33`, display: "flex", alignItems: "center", justifyContent: "space-between" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 5 }}>
              {rent.lucro >= 0 ? <TrendingUp size={15} color={C.green} /> : <TrendingDown size={15} color={C.red} />}
              <span style={{ fontSize: 13, fontWeight: 700, color: rent.lucro >= 0 ? C.green : C.red }}>{rent.lucro >= 0 ? "Lucro" : "Prejuízo"}</span>
            </div>
            <div style={{ textAlign: "right" }}>
              <div style={{ fontWeight: 800, fontSize: 17, color: rent.lucro >= 0 ? C.green : C.red, ...monoStyle }}>{currency(Math.abs(rent.lucro))}</div>
              {rent.margem !== null && <div style={{ fontSize: 11, color: C.inkSoft, ...monoStyle }}>{rent.margem >= 0 ? "+" : ""}{rent.margem.toFixed(1)}% sobre o custo</div>}
            </div>
          </div>
        </Card>
      )}

      <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 16, padding: "8px 12px", borderRadius: 10, backgroundColor: C.leatherSoft, border: `1px solid ${C.leather}33` }}>
        {op.modoRateio === "rotativo" ? <RotateCw size={14} color={C.leather} /> : <Users2 size={14} color={C.leather} />}
        <span style={{ fontSize: 12, color: C.leather, fontWeight: 600 }}>
          {op.modoRateio === "rotativo" ? "Entrada dividida · parcelas em rodízio (1 sócio por vez)" : "Todas as parcelas divididas entre os sócios"}
        </span>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginBottom: 16 }}>
        <div style={statBox}>
          <div style={{ fontSize: 10, textTransform: "uppercase", letterSpacing: "0.1em", color: C.leather, marginBottom: 4, ...monoStyle }}>Valor total</div>
          <div style={{ fontWeight: 800, ...monoStyle }}>{currency(total)}</div>
        </div>
        <div style={statBox}>
          <div style={{ fontSize: 10, textTransform: "uppercase", letterSpacing: "0.1em", color: C.leather, marginBottom: 4, ...monoStyle }}>{op.tipo === "compra" ? "Já pago" : "Já recebido"}</div>
          <div style={{ fontWeight: 800, color: C.green, ...monoStyle }}>{currency(pago)}</div>
        </div>
        <div style={{ ...statBox, gridColumn: "1 / span 2" }}>
          <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 6 }}>
            <span style={{ fontSize: 10, textTransform: "uppercase", letterSpacing: "0.1em", color: C.leather, ...monoStyle }}>Restante</span>
            <span style={{ fontSize: 10, color: C.inkSoft, ...monoStyle }}>{pct}% concluído</span>
          </div>
          <div style={{ fontWeight: 800, color: C.red, ...monoStyle, marginBottom: 6 }}>{currency(restante)}</div>
          <div style={{ height: 7, borderRadius: 9999, backgroundColor: C.track, overflow: "hidden" }}>
            <div style={{ height: "100%", width: `${pct}%`, backgroundColor: C.green }} />
          </div>
        </div>
      </div>

      {comissaoItem && (
        <Card style={{ marginBottom: 16, backgroundColor: C.goldSoft, border: `1px solid ${C.gold}33` }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
              <Wallet size={14} color={C.gold} />
              <span style={{ fontWeight: 700, fontSize: 13, color: C.gold }}>Comissão (controlada separadamente)</span>
            </div>
            <span style={{ fontWeight: 800, fontSize: 14, ...monoStyle }}>{currency(comissaoItem.valor)}</span>
          </div>
        </Card>
      )}

      <div style={{ marginBottom: 20 }}>
        <SectionLabel>Saldo por sócio</SectionLabel>
        <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
          {op.socios.map((s) => {
            const info = porSocio[s] || { devido: 0, pago: 0 };
            const deve = info.devido - info.pago;
            return (
              <div key={s} style={{ display: "flex", alignItems: "center", gap: 8, backgroundColor: C.surface, border: `1px solid ${C.inkFaint}`, borderRadius: 8, padding: "6px 12px" }}>
                <Avatar name={s} list={op.socios} />
                <span style={{ fontSize: 14, flex: 1 }}>{s}</span>
                <span style={{ fontSize: 12, fontWeight: 700, color: deve > 0.5 ? C.red : C.green, ...monoStyle }}>{deve > 0.5 ? `deve ${currency(deve)}` : "em dia"}</span>
              </div>
            );
          })}
        </div>
      </div>

      <SectionLabel>Parcelas</SectionLabel>
      <div style={{ display: "flex", flexDirection: "column", gap: 8, marginBottom: 20 }}>
        {items.map((it) => {
          const chargesForRow = encargos.filter((e) => e.key === it.key);
          const allPaid = chargesForRow.every((e) => isPago(pagamentos[op.id]?.[e.key]?.[e.socio]));
          const atrasadaRow = !allPaid && it.data < now;
          return (
            <div key={it.key} style={{ borderRadius: 12, border: `1px solid ${allPaid ? `${C.green}55` : atrasadaRow ? `${C.red}55` : C.inkFaint}`, backgroundColor: allPaid ? C.greenSoft : atrasadaRow ? C.redSoft : C.surface, padding: 12 }}>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 8 }}>
                <div>
                  <span style={{ fontWeight: 700, fontSize: 14 }}>{it.label}</span>
                  <span style={{ fontSize: 11, color: C.inkSoft, marginLeft: 6 }}>vence {formatDate(it.data)}</span>
                </div>
                <span style={{ fontWeight: 800, fontSize: 14, ...monoStyle }}>{currency(it.valor)}</span>
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                {chargesForRow.map((e) => {
                  const entry = pagamentos[op.id]?.[e.key]?.[e.socio];
                  const paid = isPago(entry);
                  const comprovante = hasComprovante(entry);
                  const atrasado = !paid && e.data < now;
                  const key = imgCompKey(op.id, e.key, e.socio);
                  const isUploading = uploading === key;
                  return (
                    <div key={e.socio} style={{ display: "flex", alignItems: "center", gap: 8, padding: "6px 8px", borderRadius: 8, backgroundColor: C.surface, border: `1px solid ${C.inkFaint}` }}>
                      <Avatar name={e.socio} list={op.socios} size={22} />
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ fontSize: 12, fontWeight: 600, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{e.socio}</div>
                        <div style={{ fontSize: 11, color: C.inkSoft, ...monoStyle }}>{currency(e.valorPessoa)}</div>
                      </div>
                      {!paid && (
                        <button onClick={() => openPicker(e.key, e.socio)} disabled={isUploading}
                          style={{ display: "flex", alignItems: "center", gap: 4, padding: "5px 9px", borderRadius: 8, fontSize: 11, fontWeight: 700, cursor: "pointer", backgroundColor: "transparent", border: `1.5px dashed ${C.tech}`, color: C.tech, whiteSpace: "nowrap" }}>
                          <Paperclip size={11} /> {isUploading ? "enviando…" : "comprovante"}
                        </button>
                      )}
                      {paid && comprovante && imagens[key] && (
                        <img src={imagens[key]} alt="comprovante" onClick={() => setLightbox(imagens[key])} style={{ width: 32, height: 32, borderRadius: 6, objectFit: "cover", cursor: "pointer", border: `1px solid ${C.inkFaint}` }} />
                      )}
                      {!paid && <StatusPill status={atrasado ? "atrasado" : "pendente"} tipo={op.tipo} />}
                      {paid && (
                        <button onClick={() => onRemove(op.id, e.key, e.socio)} title="Desfazer" style={{ padding: 4, borderRadius: 8, background: "none", border: "none", color: C.inkSoft, cursor: "pointer" }}>
                          <X size={13} />
                        </button>
                      )}
                      {paid && <StatusPill status="pago" tipo={op.tipo} />}
                    </div>
                  );
                })}
              </div>
              {!allPaid && (
                <div style={{ marginTop: 6, display: "flex", flexWrap: "wrap", justifyContent: "flex-end", gap: 4 }}>
                  {chargesForRow.filter((e) => !isPago(pagamentos[op.id]?.[e.key]?.[e.socio])).map((e) => (
                    <button key={e.socio} onClick={() => onMarkSemComprovante(op.id, e.key, e.socio)} style={{ fontSize: 10, color: C.inkSoft, background: "none", border: "none", textDecoration: "underline", cursor: "pointer", padding: "2px 4px" }}>
                      marcar {e.socio} sem comprovante
                    </button>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>

      <DespesasSection op={op} onUpdateOp={onUpdateOp} />
      <TimelineSection op={op} onUpdateOp={onUpdateOp} />

      <div style={{ display: "flex", gap: 8, marginTop: 24 }}>
        <GhostButton onClick={onEdit} style={{ flex: 1 }}>Editar operação</GhostButton>
        {!confirmDelete ? (
          <button onClick={() => setConfirmDelete(true)} style={{ padding: 10, borderRadius: 9999, border: `2px solid ${C.red}4d`, color: C.red, backgroundColor: "transparent", cursor: "pointer" }}>
            <Trash2 size={16} />
          </button>
        ) : (
          <button onClick={onDelete} style={{ padding: "10px 14px", borderRadius: 9999, backgroundColor: C.red, color: "white", fontSize: 14, fontWeight: 700, border: "none", cursor: "pointer" }}>
            Confirmar exclusão
          </button>
        )}
      </div>
      {saving && <div style={{ textAlign: "center", fontSize: 10, color: C.tech, marginTop: 12, ...monoStyle }}>salvando…</div>}
    </div>
  );
}

// ---------- Despesas extras ----------
function DespesasSection({ op, onUpdateOp }) {
  const despesas = op.despesas || [];
  const [showForm, setShowForm] = useState(false);
  const [categoria, setCategoria] = useState("veterinario");
  const [descricao, setDescricao] = useState("");
  const [valor, setValor] = useState("");
  const [data, setData] = useState(new Date().toISOString().slice(0, 10));
  const [pagoPor, setPagoPor] = useState(op.socios[0] || "");
  const [fotoPreview, setFotoPreview] = useState(null);
  const [imagens, setImagens] = useState({});
  const [lightbox, setLightbox] = useState(null);
  const [salvando, setSalvando] = useState(false);
  const fotoRef = useRef(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const found = {};
      for (const d of despesas) {
        if (!d.temFoto) continue;
        try { const r = await appStorage.get(imgDespesaKey(op.id, d.id), true); if (r && r.value) found[d.id] = r.value; } catch (e) {}
      }
      if (!cancelled) setImagens(found);
    })();
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [op.id, despesas.length]);

  async function handleFoto(e) {
    const file = e.target.files && e.target.files[0];
    e.target.value = "";
    if (!file) return;
    try { setFotoPreview(await compressImage(file, 900, 0.6)); } catch (err) {}
  }

  async function salvar() {
    if (!descricao.trim() || !valor) return;
    const id = `desp-${Date.now()}`;
    setSalvando(true);
    if (fotoPreview) {
      try { await appStorage.set(imgDespesaKey(op.id, id), fotoPreview, true); } catch (e) {}
    }
    const nova = { id, categoria, descricao: descricao.trim(), valor: Number(valor) || 0, data, pagoPor, temFoto: !!fotoPreview };
    onUpdateOp({ ...op, despesas: [...despesas, nova] });
    setSalvando(false);
    setShowForm(false);
    setDescricao(""); setValor(""); setFotoPreview(null);
  }
  function remover(id) {
    onUpdateOp({ ...op, despesas: despesas.filter((d) => d.id !== id) });
  }

  const total = despesasTotal(op);
  const inputStyle = { width: "100%", backgroundColor: C.surface, border: `1px solid ${C.inkFaint}`, borderRadius: 8, padding: "8px 10px", fontSize: 13, marginTop: 4, boxSizing: "border-box", fontFamily: "inherit" };

  return (
    <div style={{ marginBottom: 20 }}>
      <SectionLabel right={<span style={{ fontSize: 12, fontWeight: 700, ...monoStyle, color: C.leather }}>{currency(total)}</span>}>Despesas extras</SectionLabel>

      {lightbox && (
        <div onClick={() => setLightbox(null)} style={{ position: "fixed", inset: 0, backgroundColor: "rgba(0,0,0,0.85)", zIndex: 50, display: "flex", alignItems: "center", justifyContent: "center", padding: 24 }}>
          <img src={lightbox} alt="comprovante" style={{ maxWidth: "100%", maxHeight: "100%", borderRadius: 8 }} />
        </div>
      )}

      <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
        {despesas.length === 0 && !showForm && <p style={{ fontSize: 13, color: C.inkSoft }}>Nenhuma despesa lançada — veterinário, alimentação, transporte etc.</p>}
        {despesas.slice().sort((a, b) => new Date(b.data) - new Date(a.data)).map((d) => {
          const info = categoriaInfo(d.categoria);
          return (
            <div key={d.id} style={{ display: "flex", alignItems: "center", gap: 8, padding: "8px 10px", borderRadius: 10, backgroundColor: C.surface, border: `1px solid ${C.inkFaint}` }}>
              <span style={{ width: 30, height: 30, borderRadius: 8, backgroundColor: C.leatherSoft, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                <info.Icon size={14} color={C.leather} />
              </span>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: 13, fontWeight: 600, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{d.descricao}</div>
                <div style={{ fontSize: 11, color: C.inkSoft }}>{info.label} · {formatDate(new Date(d.data + "T12:00:00"))} · pago por {d.pagoPor}</div>
              </div>
              {d.temFoto && imagens[d.id] && (
                <img src={imagens[d.id]} alt="comprovante" onClick={() => setLightbox(imagens[d.id])} style={{ width: 28, height: 28, borderRadius: 6, objectFit: "cover", cursor: "pointer" }} />
              )}
              <span style={{ fontWeight: 700, fontSize: 13, ...monoStyle }}>{currency(d.valor)}</span>
              <button onClick={() => remover(d.id)} style={{ background: "none", border: "none", color: C.inkSoft, cursor: "pointer", padding: 2 }}>
                <X size={13} />
              </button>
            </div>
          );
        })}
      </div>

      {!showForm ? (
        <button onClick={() => setShowForm(true)} style={{ marginTop: 8, display: "flex", alignItems: "center", gap: 6, padding: "8px 12px", borderRadius: 9999, border: `1.5px dashed ${C.leather}`, color: C.leather, backgroundColor: "transparent", fontSize: 12, fontWeight: 700, cursor: "pointer" }}>
          <Plus size={14} /> Lançar despesa
        </button>
      ) : (
        <div style={{ marginTop: 10, padding: 12, borderRadius: 12, border: `1px solid ${C.inkFaint}`, backgroundColor: C.surfaceSoft }}>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginBottom: 8 }}>
            {CATEGORIAS_DESPESA.map((c) => (
              <button key={c.id} onClick={() => setCategoria(c.id)} style={{ display: "flex", alignItems: "center", gap: 4, padding: "5px 9px", borderRadius: 9999, fontSize: 11, fontWeight: 700, cursor: "pointer", backgroundColor: categoria === c.id ? C.leather : "transparent", color: categoria === c.id ? "white" : C.inkSoft, border: `1.5px solid ${categoria === c.id ? C.leather : C.inkFaint}` }}>
                <c.Icon size={11} /> {c.label}
              </button>
            ))}
          </div>
          <input style={inputStyle} placeholder="Descrição (ex: vacina aftosa)" value={descricao} onChange={(e) => setDescricao(e.target.value)} />
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
            <input type="number" style={inputStyle} placeholder="Valor (R$)" value={valor} onChange={(e) => setValor(e.target.value)} />
            <input type="date" style={inputStyle} value={data} onChange={(e) => setData(e.target.value)} />
          </div>
          <div style={{ marginTop: 8 }}>
            <span style={{ fontSize: 11, color: C.inkSoft }}>Pago por</span>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginTop: 4 }}>
              {op.socios.map((s) => (
                <button key={s} onClick={() => setPagoPor(s)} style={{ padding: "4px 9px", borderRadius: 9999, fontSize: 11, fontWeight: 700, cursor: "pointer", backgroundColor: pagoPor === s ? colorFor(s, op.socios) : "transparent", color: pagoPor === s ? "white" : C.inkSoft, border: `1.5px solid ${pagoPor === s ? colorFor(s, op.socios) : C.inkFaint}` }}>{s}</button>
              ))}
            </div>
          </div>
          <input ref={fotoRef} type="file" accept="image/*" style={{ display: "none" }} onChange={handleFoto} />
          <button onClick={() => fotoRef.current?.click()} style={{ marginTop: 8, display: "flex", alignItems: "center", gap: 5, fontSize: 11, color: C.tech, background: "none", border: "none", cursor: "pointer", padding: 0 }}>
            <Paperclip size={12} /> {fotoPreview ? "comprovante anexado ✓" : "anexar nota/comprovante (opcional)"}
          </button>
          <div style={{ display: "flex", gap: 8, marginTop: 10 }}>
            <GhostButton onClick={() => { setShowForm(false); setFotoPreview(null); }} style={{ flex: 1, padding: "8px 0", fontSize: 12 }}>Cancelar</GhostButton>
            <PrimaryButton onClick={salvar} disabled={salvando} style={{ flex: 1, padding: "8px 0", fontSize: 12 }}>{salvando ? "Salvando…" : "Salvar"}</PrimaryButton>
          </div>
        </div>
      )}
    </div>
  );
}

// ---------- Linha do tempo do animal ----------
function TimelineSection({ op, onUpdateOp }) {
  const eventos = op.eventos || [];
  const [showForm, setShowForm] = useState(false);
  const [tipo, setTipo] = useState("peso");
  const [descricao, setDescricao] = useState("");
  const [pesoKg, setPesoKg] = useState("");
  const [data, setData] = useState(new Date().toISOString().slice(0, 10));
  const [fotoPreview, setFotoPreview] = useState(null);
  const [imagens, setImagens] = useState({});
  const [lightbox, setLightbox] = useState(null);
  const [salvando, setSalvando] = useState(false);
  const fotoRef = useRef(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const found = {};
      for (const ev of eventos) {
        if (!ev.temFoto) continue;
        try { const r = await appStorage.get(imgEventoKey(op.id, ev.id), true); if (r && r.value) found[ev.id] = r.value; } catch (e) {}
      }
      if (!cancelled) setImagens(found);
    })();
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [op.id, eventos.length]);

  async function handleFoto(e) {
    const file = e.target.files && e.target.files[0];
    e.target.value = "";
    if (!file) return;
    try { setFotoPreview(await compressImage(file, 1000, 0.65)); } catch (err) {}
  }

  async function salvar() {
    if (!descricao.trim() && tipo !== "peso") return;
    if (tipo === "peso" && !pesoKg) return;
    const id = `evt-${Date.now()}`;
    setSalvando(true);
    if (fotoPreview) {
      try { await appStorage.set(imgEventoKey(op.id, id), fotoPreview, true); } catch (e) {}
    }
    const novo = { id, tipo, descricao: descricao.trim(), pesoKg: tipo === "peso" ? Number(pesoKg) || 0 : null, data, temFoto: !!fotoPreview };
    onUpdateOp({ ...op, eventos: [...eventos, novo] });
    setSalvando(false);
    setShowForm(false);
    setDescricao(""); setPesoKg(""); setFotoPreview(null);
  }
  function remover(id) {
    onUpdateOp({ ...op, eventos: eventos.filter((e) => e.id !== id) });
  }

  const ordenados = eventos.slice().sort((a, b) => new Date(b.data) - new Date(a.data));
  const inputStyle = { width: "100%", backgroundColor: C.surface, border: `1px solid ${C.inkFaint}`, borderRadius: 8, padding: "8px 10px", fontSize: 13, marginTop: 4, boxSizing: "border-box", fontFamily: "inherit" };

  return (
    <div style={{ marginBottom: 20 }}>
      <SectionLabel>Linha do tempo do animal</SectionLabel>

      {lightbox && (
        <div onClick={() => setLightbox(null)} style={{ position: "fixed", inset: 0, backgroundColor: "rgba(0,0,0,0.85)", zIndex: 50, display: "flex", alignItems: "center", justifyContent: "center", padding: 24 }}>
          <img src={lightbox} alt="registro" style={{ maxWidth: "100%", maxHeight: "100%", borderRadius: 8 }} />
        </div>
      )}

      {ordenados.length === 0 && !showForm && <p style={{ fontSize: 13, color: C.inkSoft, marginBottom: 8 }}>Nenhum registro ainda — pesagem, vacina, inseminação, nascimento de bezerro…</p>}

      <div style={{ position: "relative", display: "flex", flexDirection: "column", gap: 12 }}>
        {ordenados.map((ev, i) => {
          const info = tipoEventoInfo(ev.tipo);
          return (
            <div key={ev.id} style={{ display: "flex", gap: 10 }}>
              <div style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
                <span style={{ width: 28, height: 28, borderRadius: "9999px", backgroundColor: C.greenSoft, border: `1.5px solid ${C.green}`, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                  <info.Icon size={13} color={C.green} />
                </span>
                {i < ordenados.length - 1 && <span style={{ width: 1, flex: 1, backgroundColor: C.inkFaint, marginTop: 4 }} />}
              </div>
              <div style={{ flex: 1, paddingBottom: 10, minWidth: 0 }}>
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
                  <div style={{ fontSize: 13, fontWeight: 700 }}>{info.label}{ev.tipo === "peso" ? ` · ${ev.pesoKg} kg` : ""}</div>
                  <button onClick={() => remover(ev.id)} style={{ background: "none", border: "none", color: C.inkSoft, cursor: "pointer", padding: 2 }}><X size={12} /></button>
                </div>
                <div style={{ fontSize: 11, color: C.inkSoft }}>{formatDate(new Date(ev.data + "T12:00:00"))}</div>
                {ev.descricao && <div style={{ fontSize: 13, marginTop: 3 }}>{ev.descricao}</div>}
                {ev.temFoto && imagens[ev.id] && (
                  <img src={imagens[ev.id]} alt={info.label} onClick={() => setLightbox(imagens[ev.id])} style={{ marginTop: 6, width: 72, height: 72, borderRadius: 8, objectFit: "cover", cursor: "pointer", border: `1px solid ${C.inkFaint}` }} />
                )}
              </div>
            </div>
          );
        })}
      </div>

      {!showForm ? (
        <button onClick={() => setShowForm(true)} style={{ display: "flex", alignItems: "center", gap: 6, padding: "8px 12px", borderRadius: 9999, border: `1.5px dashed ${C.green}`, color: C.green, backgroundColor: "transparent", fontSize: 12, fontWeight: 700, cursor: "pointer" }}>
          <Plus size={14} /> Adicionar registro
        </button>
      ) : (
        <div style={{ padding: 12, borderRadius: 12, border: `1px solid ${C.inkFaint}`, backgroundColor: C.surfaceSoft }}>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginBottom: 8 }}>
            {TIPOS_EVENTO.map((t) => (
              <button key={t.id} onClick={() => setTipo(t.id)} style={{ display: "flex", alignItems: "center", gap: 4, padding: "5px 9px", borderRadius: 9999, fontSize: 11, fontWeight: 700, cursor: "pointer", backgroundColor: tipo === t.id ? C.green : "transparent", color: tipo === t.id ? "white" : C.inkSoft, border: `1.5px solid ${tipo === t.id ? C.green : C.inkFaint}` }}>
                <t.Icon size={11} /> {t.label}
              </button>
            ))}
          </div>
          <div style={{ display: "grid", gridTemplateColumns: tipo === "peso" ? "1fr 1fr" : "1fr", gap: 8 }}>
            {tipo === "peso" && <input type="number" style={inputStyle} placeholder="Peso (kg)" value={pesoKg} onChange={(e) => setPesoKg(e.target.value)} />}
            <input type="date" style={inputStyle} value={data} onChange={(e) => setData(e.target.value)} />
          </div>
          <input style={inputStyle} placeholder="Observações (opcional)" value={descricao} onChange={(e) => setDescricao(e.target.value)} />
          <input ref={fotoRef} type="file" accept="image/*" style={{ display: "none" }} onChange={handleFoto} />
          <button onClick={() => fotoRef.current?.click()} style={{ marginTop: 8, display: "flex", alignItems: "center", gap: 5, fontSize: 11, color: C.tech, background: "none", border: "none", cursor: "pointer", padding: 0 }}>
            <Camera size={12} /> {fotoPreview ? "foto anexada ✓" : "anexar foto (opcional)"}
          </button>
          <div style={{ display: "flex", gap: 8, marginTop: 10 }}>
            <GhostButton onClick={() => { setShowForm(false); setFotoPreview(null); }} style={{ flex: 1, padding: "8px 0", fontSize: 12 }}>Cancelar</GhostButton>
            <PrimaryButton onClick={salvar} disabled={salvando} style={{ flex: 1, padding: "8px 0", fontSize: 12 }}>{salvando ? "Salvando…" : "Salvar"}</PrimaryButton>
          </div>
        </div>
      )}
    </div>
  );
}

// ---------- Form nova/editar operação ----------
function OperacaoForm({ sociosGlobais, initial, comprasDisponiveis, onCancel, onSave }) {
  const [tipo, setTipo] = useState(initial?.tipo || "compra");
  const [animalNome, setAnimalNome] = useState(initial?.animalNome || "");
  const [animalRegistro, setAnimalRegistro] = useState(initial?.animalRegistro || "");
  const [dataOperacao, setDataOperacao] = useState(initial?.dataOperacao || new Date().toISOString().slice(0, 10));
  const [valorLote, setValorLote] = useState(initial?.valorLote ?? "");
  const [valorEntrada, setValorEntrada] = useState(initial?.valorEntrada ?? "");
  const [valorComissao, setValorComissao] = useState(initial?.valorComissao ?? "");
  const [qtdParcelas, setQtdParcelas] = useState(initial?.qtdParcelas ?? "");
  const [valorParcela, setValorParcela] = useState(initial?.valorParcela ?? "");
  const [observacoes, setObservacoes] = useState(initial?.observacoes || "");
  const [socios, setSocios] = useState(initial?.socios || sociosGlobais);
  const [modoRateio, setModoRateio] = useState(initial?.modoRateio || "rotativo");
  const [vendaDeId, setVendaDeId] = useState(initial?.vendaDeId || "");
  const [fotoPreview, setFotoPreview] = useState(null);
  const [savingImg, setSavingImg] = useState(false);
  const fotoInputRef = useRef(null);

  useEffect(() => {
    let cancelled = false;
    if (initial?.id) {
      (async () => {
        try { const r = await appStorage.get(imgAnimalKey(initial.id), true); if (r && r.value && !cancelled) setFotoPreview(r.value); } catch (e) {}
      })();
    }
    return () => { cancelled = true; };
  }, [initial?.id]);

  function toggleSocio(s) { setSocios((prev) => (prev.includes(s) ? prev.filter((x) => x !== s) : [...prev, s])); }
  function moveSocio(idx, dir) {
    setSocios((prev) => {
      const next = [...prev];
      const j = idx + dir;
      if (j < 0 || j >= next.length) return prev;
      [next[idx], next[j]] = [next[j], next[idx]];
      return next;
    });
  }
  async function handleFotoChange(e) {
    const file = e.target.files && e.target.files[0];
    e.target.value = "";
    if (!file) return;
    try { setFotoPreview(await compressImage(file, 1000, 0.65)); } catch (err) {}
  }

  function pickCompra(id) {
    setVendaDeId(id);
    if (id) {
      const c = comprasDisponiveis.find((o) => o.id === id);
      if (c) {
        if (!animalNome) setAnimalNome(c.animalNome);
        if (!animalRegistro) setAnimalRegistro(c.animalRegistro);
      }
    }
  }

  async function handleSave() {
    if (!animalNome.trim() || socios.length === 0) return;
    const id = initial?.id || `op-${Date.now()}`;
    if (fotoPreview) {
      setSavingImg(true);
      try { await appStorage.set(imgAnimalKey(id), fotoPreview, true); } catch (e) {}
      setSavingImg(false);
    }
    onSave({
      id, tipo,
      animalNome: animalNome.trim(),
      animalRegistro: animalRegistro.trim(),
      dataOperacao,
      valorLote: Number(valorLote) || 0,
      valorEntrada: Number(valorEntrada) || 0,
      valorComissao: tipo === "compra" ? Number(valorComissao) || 0 : 0,
      qtdParcelas: Number(qtdParcelas) || 0,
      valorParcela: Number(valorParcela) || 0,
      socios, modoRateio,
      observacoes: observacoes.trim(),
      despesas: initial?.despesas || [],
      eventos: initial?.eventos || [],
      vendaDeId: tipo === "venda" ? (vendaDeId || null) : null,
    });
  }

  const inputStyle = { width: "100%", backgroundColor: C.surface, border: `1px solid ${C.inkFaint}`, borderRadius: 8, padding: "9px 12px", fontSize: 14, marginTop: 4, boxSizing: "border-box", fontFamily: "inherit" };

  return (
    <div style={{ marginTop: 16, display: "flex", flexDirection: "column", gap: 16, paddingBottom: 24 }}>
      <div>
        <label style={labelStyle}>Tipo de operação</label>
        <div style={{ display: "flex", gap: 8, marginTop: 4 }}>
          <button onClick={() => setTipo("compra")} style={{ flex: 1, padding: "9px 0", borderRadius: 8, fontSize: 14, fontWeight: 700, cursor: "pointer", backgroundColor: tipo === "compra" ? C.red : "transparent", color: tipo === "compra" ? "white" : C.inkSoft, border: `2px solid ${tipo === "compra" ? C.red : C.inkFaint}` }}>Compra</button>
          <button onClick={() => setTipo("venda")} style={{ flex: 1, padding: "9px 0", borderRadius: 8, fontSize: 14, fontWeight: 700, cursor: "pointer", backgroundColor: tipo === "venda" ? C.green : "transparent", color: tipo === "venda" ? "white" : C.inkSoft, border: `2px solid ${tipo === "venda" ? C.green : C.inkFaint}` }}>Venda</button>
        </div>
      </div>

      {tipo === "venda" && comprasDisponiveis.length > 0 && (
        <div>
          <label style={labelStyle}>Referente a uma compra já cadastrada? (opcional)</label>
          <select style={inputStyle} value={vendaDeId} onChange={(e) => pickCompra(e.target.value)}>
            <option value="">Nenhuma / animal novo</option>
            {comprasDisponiveis.map((c) => (
              <option key={c.id} value={c.id}>{c.animalNome} — {c.animalRegistro || "s/ registro"}</option>
            ))}
          </select>
          <p style={{ fontSize: 11, color: C.inkSoft, marginTop: 4 }}>Vinculando, o app calcula lucro/prejuízo automaticamente na tela da venda.</p>
        </div>
      )}

      <div>
        <label style={labelStyle}>Foto do animal</label>
        <input ref={fotoInputRef} type="file" accept="image/*" style={{ display: "none" }} onChange={handleFotoChange} />
        <button onClick={() => fotoInputRef.current?.click()} style={{ marginTop: 6, width: "100%", borderRadius: 10, border: `1.5px dashed ${C.inkFaint}`, backgroundColor: C.surface, cursor: "pointer", overflow: "hidden", padding: 0 }}>
          {fotoPreview ? <img src={fotoPreview} alt="animal" style={{ width: "100%", height: 140, objectFit: "cover", display: "block" }} /> : (
            <div style={{ height: 100, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 6, color: C.inkSoft }}>
              <Camera size={22} /><span style={{ fontSize: 12 }}>Toque para adicionar foto</span>
            </div>
          )}
        </button>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
        <div><label style={labelStyle}>Animal</label><input style={inputStyle} value={animalNome} onChange={(e) => setAnimalNome(e.target.value)} placeholder="Ex: Cachimbada" /></div>
        <div><label style={labelStyle}>Registro</label><input style={inputStyle} value={animalRegistro} onChange={(e) => setAnimalRegistro(e.target.value)} placeholder="Ex: TVCA 817" /></div>
      </div>

      <div><label style={labelStyle}>Data da {tipo === "compra" ? "compra" : "venda"}</label><input type="date" style={inputStyle} value={dataOperacao} onChange={(e) => setDataOperacao(e.target.value)} /></div>

      <div><label style={labelStyle}>Valor {tipo === "compra" ? "do lote" : "da venda"} (R$)</label><input type="number" style={inputStyle} value={valorLote} onChange={(e) => setValorLote(e.target.value)} placeholder="25500" /></div>

      <div style={{ display: "grid", gridTemplateColumns: tipo === "compra" ? "1fr 1fr" : "1fr", gap: 12 }}>
        <div><label style={labelStyle}>Entrada (R$)</label><input type="number" style={inputStyle} value={valorEntrada} onChange={(e) => setValorEntrada(e.target.value)} placeholder="0 se não houver" /></div>
        {tipo === "compra" && <div><label style={labelStyle}>Comissão (R$)</label><input type="number" style={inputStyle} value={valorComissao} onChange={(e) => setValorComissao(e.target.value)} placeholder="2040" /></div>}
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
        <div><label style={labelStyle}>Qtd. de parcelas</label><input type="number" style={inputStyle} value={qtdParcelas} onChange={(e) => setQtdParcelas(e.target.value)} placeholder="29" /></div>
        <div><label style={labelStyle}>Valor da parcela (R$)</label><input type="number" style={inputStyle} value={valorParcela} onChange={(e) => setValorParcela(e.target.value)} placeholder="850" /></div>
      </div>

      <div>
        <label style={labelStyle}>Dinâmica das parcelas</label>
        <div style={{ display: "flex", flexDirection: "column", gap: 6, marginTop: 4 }}>
          <button onClick={() => setModoRateio("rotativo")} style={{ textAlign: "left", padding: "10px 12px", borderRadius: 10, cursor: "pointer", backgroundColor: modoRateio === "rotativo" ? C.greenSoft : "transparent", border: `2px solid ${modoRateio === "rotativo" ? C.green : C.inkFaint}` }}>
            <div style={{ fontSize: 13, fontWeight: 700, color: modoRateio === "rotativo" ? C.green : C.ink }}>Revezamento (recomendado)</div>
            <div style={{ fontSize: 12, color: C.inkSoft, marginTop: 2 }}>Entrada dividida entre todos. Cada parcela mensal é paga inteira por um sócio, em rodízio.</div>
          </button>
          <button onClick={() => setModoRateio("dividido")} style={{ textAlign: "left", padding: "10px 12px", borderRadius: 10, cursor: "pointer", backgroundColor: modoRateio === "dividido" ? C.greenSoft : "transparent", border: `2px solid ${modoRateio === "dividido" ? C.green : C.inkFaint}` }}>
            <div style={{ fontSize: 13, fontWeight: 700, color: modoRateio === "dividido" ? C.green : C.ink }}>Dividido igualmente</div>
            <div style={{ fontSize: 12, color: C.inkSoft, marginTop: 2 }}>Todo mês, todos pagam a fração igual da parcela.</div>
          </button>
        </div>
      </div>

      <div>
        <label style={labelStyle}>Sócios desta operação {modoRateio === "rotativo" && "(ordem define o rodízio)"}</label>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginTop: 6 }}>
          {sociosGlobais.map((s) => {
            const active = socios.includes(s);
            const c = colorFor(s, sociosGlobais);
            return <button key={s} onClick={() => toggleSocio(s)} style={{ padding: "5px 10px", borderRadius: 9999, fontSize: 12, fontWeight: 700, cursor: "pointer", backgroundColor: active ? c : "transparent", color: active ? "white" : C.inkSoft, border: `2px solid ${active ? c : C.inkFaint}` }}>{s}</button>;
          })}
        </div>
        {modoRateio === "rotativo" && socios.length > 0 && (
          <div style={{ marginTop: 10, display: "flex", flexDirection: "column", gap: 4 }}>
            {socios.map((s, idx) => (
              <div key={s} style={{ display: "flex", alignItems: "center", gap: 8, backgroundColor: C.surface, border: `1px solid ${C.inkFaint}`, borderRadius: 8, padding: "4px 8px" }}>
                <span style={{ fontSize: 11, color: C.leather, width: 18, ...monoStyle }}>{idx + 1}º</span>
                <span style={{ flex: 1, fontSize: 13 }}>{s}</span>
                <button onClick={() => moveSocio(idx, -1)} disabled={idx === 0} style={{ opacity: idx === 0 ? 0.3 : 1, background: "none", border: "none", cursor: "pointer", fontSize: 14, padding: 4 }}>↑</button>
                <button onClick={() => moveSocio(idx, 1)} disabled={idx === socios.length - 1} style={{ opacity: idx === socios.length - 1 ? 0.3 : 1, background: "none", border: "none", cursor: "pointer", fontSize: 14, padding: 4 }}>↓</button>
              </div>
            ))}
          </div>
        )}
      </div>

      <div><label style={labelStyle}>Observações</label><textarea style={{ ...inputStyle, resize: "vertical" }} rows={3} value={observacoes} onChange={(e) => setObservacoes(e.target.value)} placeholder="Detalhes do animal, leilão, comprador, etc." /></div>

      <div style={{ display: "flex", gap: 8, paddingTop: 8 }}>
        <GhostButton onClick={onCancel} style={{ flex: 1 }}>Cancelar</GhostButton>
        <PrimaryButton onClick={handleSave} disabled={savingImg} style={{ flex: 1 }}>{savingImg ? "Salvando…" : "Salvar operação"}</PrimaryButton>
      </div>
    </div>
  );
}

// ---------- Sócios (global) ----------
function SociosManager({ socios, onSave, onBack }) {
  const [list, setList] = useState(socios);
  const [novo, setNovo] = useState("");
  function addSocio() { if (!novo.trim() || list.includes(novo.trim())) return; setList([...list, novo.trim()]); setNovo(""); }
  function removeSocio(s) { setList(list.filter((x) => x !== s)); }
  return (
    <div style={{ marginTop: 16 }}>
      <p style={{ fontSize: 14, color: C.inkSoft, marginBottom: 16 }}>Lista geral de sócios, sugerida ao criar uma nova operação. Cada operação pode usar um grupo diferente.</p>
      <div style={{ display: "flex", flexDirection: "column", gap: 6, marginBottom: 16 }}>
        {list.map((s) => (
          <div key={s} style={{ display: "flex", alignItems: "center", gap: 8, backgroundColor: C.surface, border: `1px solid ${C.inkFaint}`, borderRadius: 8, padding: "8px 12px" }}>
            <Avatar name={s} list={list} />
            <span style={{ fontSize: 14, flex: 1 }}>{s}</span>
            <button onClick={() => removeSocio(s)} style={{ color: C.red, padding: 4, background: "none", border: "none", cursor: "pointer" }}><X size={15} /></button>
          </div>
        ))}
      </div>
      <div style={{ display: "flex", gap: 8, marginBottom: 24 }}>
        <input style={{ flex: 1, backgroundColor: C.surface, border: `1px solid ${C.inkFaint}`, borderRadius: 8, padding: "8px 12px", fontSize: 14, fontFamily: "inherit" }} placeholder="Nome do sócio" value={novo} onChange={(e) => setNovo(e.target.value)} onKeyDown={(e) => e.key === "Enter" && addSocio()} />
        <button onClick={addSocio} style={{ padding: "0 16px", borderRadius: 8, backgroundColor: C.green, color: "white", fontSize: 14, fontWeight: 700, border: "none", cursor: "pointer" }}>Add</button>
      </div>
      <div style={{ display: "flex", gap: 8 }}>
        <GhostButton onClick={onBack} style={{ flex: 1 }}>Cancelar</GhostButton>
        <PrimaryButton onClick={() => { onSave(list); onBack(); }} style={{ flex: 1 }}>Salvar sócios</PrimaryButton>
      </div>
    </div>
  );
}
