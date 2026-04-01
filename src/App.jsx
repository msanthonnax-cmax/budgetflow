import { useState, useEffect, useMemo, useCallback, useRef } from "react";
import { PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Legend } from "recharts";

const MONTHS_SHORT = ["Jan","Fév","Mar","Avr","Mai","Jun","Jul","Aoû","Sep","Oct","Nov","Déc"];
const FULL_MONTHS = ["Janvier","Février","Mars","Avril","Mai","Juin","Juillet","Août","Septembre","Octobre","Novembre","Décembre"];
const EXPENSE_CATS = ["Loyer","Factures","Courses","Transport","Resto","Loisirs","Santé","Épargne","Autre"];
const REVENUE_CATS = ["Salaire","Freelance","Autre"];
const ACCOUNTS = ["PRO","PERSO"];
const CAT_COLORS = {Loyer:"#E8594F",Factures:"#F4A63A",Courses:"#6BCB77",Transport:"#4D96FF",Resto:"#FF6B9D",Loisirs:"#C084FC",Santé:"#2DD4BF",Épargne:"#FBBF24",Salaire:"#34D399",Freelance:"#60A5FA",Autre:"#94A3B8"};
const STORAGE_KEY = "budget_app_v3";
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const daysInMonth = (m, y) => new Date(y, m + 1, 0).getDate();
const pad = (n) => String(n).padStart(2, "0");
const fmt = (n) => {
  const s = Math.abs(n).toLocaleString("en-US", { minimumFractionDigits: 0, maximumFractionDigits: 0 });
  if (n < 0) return "-$" + s;
  if (n > 0) return "$" + s;
  return "$0";
};

function getDefault() {
  return { items: [], allocations: {}, dailyOneTime: {}, startBalances: { PRO: 0, PERSO: 0 }, year: new Date().getFullYear(), transfers: {} };
}

// ══════════════════════════════════════════════════════════
// 🔒 MOT DE PASSE — Change-le ici :
const APP_PASSWORD = "Checkmybudget1!!2026";
// ══════════════════════════════════════════════════════════

function LoginScreen({ onLogin }) {
  const [pw, setPw] = useState("");
  const [error, setError] = useState(false);
  const [shake, setShake] = useState(false);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (pw === APP_PASSWORD) {
      sessionStorage.setItem("bf_auth", "true");
      onLogin();
    } else {
      setError(true);
      setShake(true);
      setTimeout(() => setShake(false), 500);
    }
  };

  return (
    <div style={{ display: "flex", alignItems: "center", justifyContent: "center", height: "100vh", background: "#EDEAE5", fontFamily: "'IBM Plex Sans',sans-serif" }}>
      <style>{`
        @keyframes shake { 0%,100%{transform:translateX(0)} 20%,60%{transform:translateX(-8px)} 40%,80%{transform:translateX(8px)} }
      `}</style>
      <div style={{
        background: "#fff", borderRadius: 16, padding: "40px 36px", width: 360, maxWidth: "90%",
        boxShadow: "0 4px 24px rgba(0,0,0,.08)", border: "1px solid rgba(0,0,0,.06)",
        animation: shake ? "shake .4s ease" : "none",
      }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 24 }}>
          <div style={{ width: 36, height: 36, borderRadius: 9, background: "rgba(16,130,90,.08)", border: "1px solid rgba(16,130,90,.15)", display: "flex", alignItems: "center", justifyContent: "center" }}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#10825A" strokeWidth="2.5" strokeLinecap="round"><path d="M12 2v20M17 5H9.5a3.5 3.5 0 000 7h5a3.5 3.5 0 010 7H6" /></svg>
          </div>
          <div>
            <div style={{ fontSize: 17, fontWeight: 700, color: "#1E293B", letterSpacing: "-.02em" }}>BudgetFlow</div>
            <div style={{ fontSize: 11, color: "#6B7280" }}>Accès sécurisé</div>
          </div>
        </div>
        <div>
          <label style={{ display: "block", fontSize: 12, fontWeight: 600, color: "#6B7280", marginBottom: 6 }}>Mot de passe</label>
          <input
            type="password"
            value={pw}
            onChange={e => { setPw(e.target.value); setError(false); }}
            onKeyDown={e => e.key === "Enter" && handleSubmit(e)}
            placeholder="Entrez votre mot de passe"
            style={{
              width: "100%", padding: "10px 14px", borderRadius: 8, fontSize: 14,
              border: `1px solid ${error ? "#DC3545" : "rgba(0,0,0,.1)"}`,
              background: error ? "rgba(220,53,69,.03)" : "#FAFAF8",
              outline: "none", fontFamily: "'IBM Plex Sans',sans-serif", color: "#1E293B",
              boxSizing: "border-box",
            }}
            autoFocus
          />
          {error && <div style={{ color: "#DC3545", fontSize: 12, marginTop: 6, fontWeight: 500 }}>Mot de passe incorrect</div>}
          <button
            onClick={handleSubmit}
            style={{
              width: "100%", marginTop: 14, padding: "10px 0", borderRadius: 8, border: "none",
              background: "#0E7B52", color: "#fff", fontSize: 13, fontWeight: 700, cursor: "pointer",
              fontFamily: "'IBM Plex Sans',sans-serif", boxShadow: "0 2px 8px rgba(16,130,90,.2)",
            }}
          >Accéder</button>
        </div>
      </div>
    </div>
  );
}

export default function App() {
  const [authed, setAuthed] = useState(() => sessionStorage.getItem("bf_auth") === "true");
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState("setup");

  useEffect(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) setData(JSON.parse(stored));
      else setData(getDefault());
    } catch { setData(getDefault()); }
    setLoading(false);
  }, []);

  const save = useCallback((d) => {
    setData(d);
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(d)); } catch (e) { console.error(e); }
  }, []);

  if (!authed) return <LoginScreen onLogin={() => setAuthed(true)} />;

  if (loading) return (
    <div style={{ display: "flex", alignItems: "center", justifyContent: "center", height: "100vh", background: "#EDEAE5", flexDirection: "column" }}>
      <div style={{ width: 36, height: 36, border: "3px solid rgba(16,130,90,.15)", borderTop: "3px solid #10825A", borderRadius: "50%", animation: "spin 1s linear infinite" }} />
      <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
    </div>
  );
  if (!data) return null;

  return (
    <div style={S.app}>
      <style>{`
        @keyframes spin{to{transform:rotate(360deg)}}
        @keyframes fadeIn{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:translateY(0)}}
        *::-webkit-scrollbar{width:6px;height:6px}
        *::-webkit-scrollbar-track{background:rgba(0,0,0,.03)}
        *::-webkit-scrollbar-thumb{background:rgba(0,0,0,.12);border-radius:3px}
        *::-webkit-scrollbar-thumb:hover{background:rgba(0,0,0,.2)}
        input[type=number]::-webkit-inner-spin-button{opacity:0.3}
      `}</style>

      <header style={S.header}>
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <div style={S.logo}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#10825A" strokeWidth="2.5" strokeLinecap="round"><path d="M12 2v20M17 5H9.5a3.5 3.5 0 000 7h5a3.5 3.5 0 010 7H6" /></svg>
          </div>
          <div>
            <h1 style={S.title}>BudgetFlow</h1>
            <p style={S.sub}>Gestion PRO & PERSO</p>
          </div>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
          <button style={S.yrBtn} onClick={() => save({ ...data, year: data.year - 1 })}>‹</button>
          <span style={S.yrLabel}>{data.year}</span>
          <button style={S.yrBtn} onClick={() => save({ ...data, year: data.year + 1 })}>›</button>
        </div>
      </header>

      <nav style={S.nav}>
        {[["setup", "Setup"], ["allocation", "Allocations"], ["yearly", "Vue Annuelle"]].map(([k, l]) => (
          <button key={k} style={{ ...S.navBtn, ...(tab === k ? S.navAct : {}) }} onClick={() => setTab(k)}>{l}</button>
        ))}
      </nav>

      <div style={{ padding: "0 20px 40px", animation: "fadeIn .3s ease" }}>
        {tab === "setup" && <SetupTab data={data} save={save} />}
        {tab === "allocation" && <AllocationTab data={data} save={save} />}
        {tab === "yearly" && <YearlyTab data={data} save={save} />}
      </div>
    </div>
  );
}

/* ═══════════════════════════════════════ SETUP TAB ═══════════════════════════════════════ */
function SetupTab({ data, save }) {
  const [showForm, setShowForm] = useState(null);
  const [editItem, setEditItem] = useState(null);

  const addItem = (item) => save({ ...data, items: [...data.items, { ...item, id: uid() }] });
  const updateItem = (id, item) => save({ ...data, items: data.items.map(i => i.id === id ? { ...i, ...item } : i) });
  const deleteItem = (id) => { const nd = { ...data }; nd.items = nd.items.filter(i => i.id !== id); delete nd.allocations; nd.allocations = {}; Object.keys(data.allocations).forEach(k => { if (!k.startsWith(id)) nd.allocations[k] = data.allocations[k]; }); save(nd); };
  const setBal = (acc, v) => save({ ...data, startBalances: { ...data.startBalances, [acc]: v } });

  const revenues = data.items.filter(i => i.type === "revenue");
  const expenses = data.items.filter(i => i.type === "expense");

  return (
    <>
      <div style={S.balRow}>
        {ACCOUNTS.map(acc => (
          <div key={acc} style={S.balCard}>
            <span style={S.balLabel}>Solde initial — {acc}</span>
            <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
              <span style={S.dollar}>$</span>
              <input type="number" value={data.startBalances[acc] || 0} onChange={e => setBal(acc, parseFloat(e.target.value) || 0)} style={S.balInput} />
            </div>
          </div>
        ))}
      </div>

      <Section title="Revenus" onAdd={() => { setEditItem(null); setShowForm("revenue"); }}>
        <DataTable items={revenues} type="revenue" onEdit={i => { setEditItem(i); setShowForm("revenue"); }} onDelete={deleteItem} />
      </Section>

      <Section title="Dépenses" onAdd={() => { setEditItem(null); setShowForm("expense"); }}>
        <DataTable items={expenses} type="expense" onEdit={i => { setEditItem(i); setShowForm("expense"); }} onDelete={deleteItem} />
      </Section>

      <Charts items={data.items} />

      {showForm && <ItemForm type={showForm} item={editItem} allowUnassigned={showForm === "expense"} onSave={item => { editItem ? updateItem(editItem.id, item) : addItem(item); setShowForm(null); }} onCancel={() => setShowForm(null)} />}
    </>
  );
}

function Section({ title, onAdd, children }) {
  return (
    <div style={{ marginBottom: 20 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
        <h2 style={S.secTitle}>{title}</h2>
        <button style={S.addBtn} onClick={onAdd}>+ Ajouter</button>
      </div>
      {children}
    </div>
  );
}

function DataTable({ items, type, onEdit, onDelete }) {
  if (!items.length) return <p style={S.empty}>Aucun élément ajouté.</p>;
  return (
    <div style={S.tblWrap}>
      <table style={S.tbl}>
        <thead><tr>
          {["Nom", "Compte", "Catégorie", "Montant", "Récurrence", "Jour", ""].map((h, i) => <th key={i} style={S.th}>{h}</th>)}
        </tr></thead>
        <tbody>
          {items.map(i => (
            <tr key={i.id} style={S.tr}>
              <td style={S.td}>{i.name}</td>
              <td style={S.td}>{i.account === "UNASSIGNED" ? <span style={S.badgeUn}>Non assigné</span> : <span style={{ ...S.badge, ...(i.account === "PRO" ? S.bPro : S.bPerso) }}>{i.account}</span>}</td>
              <td style={S.td}><span style={{ ...S.catBadge, background: CAT_COLORS[i.category] || "#94A3B8" }}>{i.category}</span></td>
              <td style={{ ...S.td, color: type === "revenue" ? "#0E7B52" : "#DC3545", fontFamily: "'JetBrains Mono',monospace", fontWeight: 600 }}>{type === "revenue" ? "+" : "-"}{fmt(i.amount).replace("$", "")}$</td>
              <td style={S.td}>{i.recurrence === "monthly" ? "Mensuel" : "Ponctuel"}</td>
              <td style={S.td}>{i.recurrence === "monthly" ? i.dayOfMonth : "—"}</td>
              <td style={{ ...S.td, whiteSpace: "nowrap" }}>
                <button style={S.iBtn} onClick={() => onEdit(i)} title="Modifier">✏️</button>
                <button style={S.iBtn} onClick={() => onDelete(i.id)} title="Supprimer">🗑</button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function ItemForm({ type, item, onSave, onCancel, allowUnassigned }) {
  const cats = type === "expense" ? EXPENSE_CATS : REVENUE_CATS;
  const [name, setName] = useState(item?.name || "");
  const [account, setAccount] = useState(item?.account || (allowUnassigned ? "UNASSIGNED" : "PERSO"));
  const [category, setCategory] = useState(item?.category || cats[0]);
  const [amount, setAmount] = useState(item?.amount || "");
  const [recurrence, setRecurrence] = useState(item?.recurrence || "monthly");
  const [dayOfMonth, setDay] = useState(item?.dayOfMonth || 1);

  const accountOptions = allowUnassigned ? ["UNASSIGNED", ...ACCOUNTS] : ACCOUNTS;
  const accountLabels = { UNASSIGNED: "Non assigné (à allouer)", PRO: "PRO", PERSO: "PERSO" };

  return (
    <div style={S.overlay} onClick={onCancel}>
      <div style={S.modal} onClick={e => e.stopPropagation()}>
        <h3 style={S.modalTitle}>{item ? "Modifier" : "Ajouter"} {type === "expense" ? "une dépense" : "un revenu"}</h3>
        <div style={S.formGrid}>
          <label style={S.label}>Nom<input style={S.inp} value={name} onChange={e => setName(e.target.value)} placeholder="Ex: Loyer, Netflix..." /></label>
          <label style={S.label}>Compte
            <select style={S.inp} value={account} onChange={e => setAccount(e.target.value)}>
              {accountOptions.map(a => <option key={a} value={a}>{accountLabels[a]}</option>)}
            </select>
          </label>
          <label style={S.label}>Catégorie<select style={S.inp} value={category} onChange={e => setCategory(e.target.value)}>{cats.map(c => <option key={c}>{c}</option>)}</select></label>
          <label style={S.label}>Montant ($)<input style={S.inp} type="number" min="0" step="0.01" value={amount} onChange={e => setAmount(e.target.value)} placeholder="0.00" /></label>
          <label style={S.label}>Récurrence
            <select style={S.inp} value={recurrence} onChange={e => setRecurrence(e.target.value)}>
              <option value="monthly">Mensuel</option>
              <option value="none">Ponctuel</option>
            </select>
          </label>
          {recurrence === "monthly" && <label style={S.label}>Jour du mois<input style={S.inp} type="number" min="1" max="31" value={dayOfMonth} onChange={e => setDay(parseInt(e.target.value) || 1)} /></label>}
        </div>
        <div style={{ display: "flex", justifyContent: "flex-end", gap: 8, marginTop: 20 }}>
          <button style={S.cBtn} onClick={onCancel}>Annuler</button>
          <button style={S.sBtn} onClick={() => { if (!name || !amount) return; onSave({ name, account, category, amount: parseFloat(amount), recurrence, dayOfMonth: parseInt(dayOfMonth) || 1, type }); }}>Sauvegarder</button>
        </div>
      </div>
    </div>
  );
}

function Charts({ items }) {
  const expByCat = useMemo(() => {
    const m = {};
    items.filter(i => i.type === "expense" && i.recurrence === "monthly").forEach(i => { m[i.category] = (m[i.category] || 0) + i.amount; });
    return Object.entries(m).map(([name, value]) => ({ name, value, color: CAT_COLORS[name] || "#94A3B8" }));
  }, [items]);
  const byAcc = useMemo(() => ACCOUNTS.map(acc => ({
    name: acc,
    Revenus: items.filter(i => i.type === "revenue" && i.account === acc && i.recurrence === "monthly").reduce((s, i) => s + i.amount, 0),
    Dépenses: items.filter(i => i.type === "expense" && i.account === acc && i.recurrence === "monthly").reduce((s, i) => s + i.amount, 0),
  })), [items]);
  if (!items.length) return null;
  return (
    <div style={{ display: "flex", gap: 14, marginTop: 20, flexWrap: "wrap" }}>
      {expByCat.length > 0 && <div style={S.chartCard}><h3 style={S.chartT}>Dépenses mensuelles / catégorie</h3>
        <ResponsiveContainer width="100%" height={200}><PieChart><Pie data={expByCat} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={72} innerRadius={36} paddingAngle={3} stroke="none">{expByCat.map((e, i) => <Cell key={i} fill={e.color} />)}</Pie><Tooltip formatter={v => `$${v.toFixed(0)}`} contentStyle={S.ttip} /><Legend wrapperStyle={{ fontSize: 11, fontFamily: "'IBM Plex Sans',sans-serif" }} /></PieChart></ResponsiveContainer>
      </div>}
      {byAcc.some(a => a.Revenus || a.Dépenses) && <div style={S.chartCard}><h3 style={S.chartT}>Revenus vs Dépenses / compte</h3>
        <ResponsiveContainer width="100%" height={200}><BarChart data={byAcc} barGap={4}><XAxis dataKey="name" tick={{ fill: "#6B7280", fontSize: 11 }} axisLine={false} tickLine={false} /><YAxis tick={{ fill: "#6B7280", fontSize: 10 }} axisLine={false} tickLine={false} /><Tooltip contentStyle={S.ttip} formatter={v => `$${v.toFixed(0)}`} /><Bar dataKey="Revenus" fill="#10B981" radius={[5, 5, 0, 0]} /><Bar dataKey="Dépenses" fill="#EF4444" radius={[5, 5, 0, 0]} /></BarChart></ResponsiveContainer>
      </div>}
    </div>
  );
}

/* ═══════════════════════════════ ALLOCATION TAB ═══════════════════════════════ */
function AllocationTab({ data, save }) {
  const [month, setMonth] = useState(new Date().getMonth());
  const unassignedItems = data.items.filter(i => i.account === "UNASSIGNED");
  const nonRecurring = data.items.filter(i => (!i.recurrence || i.recurrence === "none") && i.account !== "UNASSIGNED");

  const setAlloc = (itemId, m, field, val) => {
    const key = `${itemId}_${m}_${field}`;
    save({ ...data, allocations: { ...data.allocations, [key]: val } });
  };
  const assignAccount = (itemId, acc) => {
    save({ ...data, items: data.items.map(i => i.id === itemId ? { ...i, account: acc } : i) });
  };

  return (
    <>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6, marginTop: 16 }}>
        <h2 style={S.secTitle}>Allocations mensuelles</h2>
        <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
          <button style={S.yrBtn} onClick={() => setMonth(Math.max(0, month - 1))}>‹</button>
          <span style={{ fontFamily: "'JetBrains Mono',monospace", fontWeight: 600, color: "#1E293B", minWidth: 100, textAlign: "center", fontSize: 14 }}>{FULL_MONTHS[month]}</span>
          <button style={S.yrBtn} onClick={() => setMonth(Math.min(11, month + 1))}>›</button>
        </div>
      </div>

      {/* UNASSIGNED recurring expenses */}
      <div style={S.allocSection}>
        <h3 style={S.allocSTitle}>
          <span style={{ display: "inline-block", width: 8, height: 8, borderRadius: "50%", background: "#FBBF24", marginRight: 8 }} />
          Dépenses non assignées (récurrentes sans compte)
        </h3>
        <p style={S.allocDesc}>Ces dépenses sont récurrentes mais pas encore attribuées à un compte. Allouez-les à PRO ou PERSO pour chaque mois, ou assignez-les définitivement.</p>
        {unassignedItems.length === 0 ? <p style={S.empty}>Aucune dépense non assignée. Créez-en dans Setup avec le compte "Non assigné".</p> : (
          <div style={S.tblWrap}><table style={S.tbl}><thead><tr>
            {["Nom", "Catégorie", "Montant", `Allouer à (${MONTHS_SHORT[month]})`, "Montant alloué", "Assigner définitivement"].map((h, i) => <th key={i} style={S.th}>{h}</th>)}
          </tr></thead><tbody>
            {unassignedItems.map(i => {
              const accKey = `${i.id}_${month}_account`;
              const amtKey = `${i.id}_${month}_amount`;
              const allocAcc = data.allocations[accKey] || "";
              const allocAmt = data.allocations[amtKey] ?? i.amount;
              return (
                <tr key={i.id} style={S.tr}>
                  <td style={S.td}>{i.name}</td>
                  <td style={S.td}><span style={{ ...S.catBadge, background: CAT_COLORS[i.category] || "#94A3B8" }}>{i.category}</span></td>
                  <td style={{ ...S.td, fontFamily: "'JetBrains Mono',monospace", color: "#DC3545" }}>-{fmt(i.amount)}</td>
                  <td style={S.td}>
                    <select style={{ ...S.inp, padding: "5px 8px", fontSize: 12, width: "auto" }} value={allocAcc} onChange={e => setAlloc(i.id, month, "account", e.target.value)}>
                      <option value="">— Choisir —</option>
                      <option value="PRO">PRO</option>
                      <option value="PERSO">PERSO</option>
                    </select>
                  </td>
                  <td style={S.td}>
                    <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
                      <span style={{ color: "#6B7280", fontSize: 12 }}>$</span>
                      <input type="number" style={{ ...S.inp, width: 80, padding: "5px 8px", fontSize: 12, fontFamily: "'JetBrains Mono',monospace" }} value={allocAmt || ""} onChange={e => setAlloc(i.id, month, "amount", parseFloat(e.target.value) || 0)} />
                    </div>
                  </td>
                  <td style={S.td}>
                    <div style={{ display: "flex", gap: 4 }}>
                      {ACCOUNTS.map(acc => (
                        <button key={acc} style={{ ...S.miniBtn, background: acc === "PRO" ? "rgba(99,102,241,.1)" : "rgba(217,119,6,.1)", color: acc === "PRO" ? "#6366F1" : "#D97706" }} onClick={() => { if (confirm(`Assigner "${i.name}" définitivement à ${acc} ?`)) assignAccount(i.id, acc); }}>→ {acc}</button>
                      ))}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody></table></div>
        )}
      </div>

      {/* Non-recurring items */}
      <div style={{ ...S.allocSection, marginTop: 20 }}>
        <h3 style={S.allocSTitle}>
          <span style={{ display: "inline-block", width: 8, height: 8, borderRadius: "50%", background: "#60A5FA", marginRight: 8 }} />
          Éléments ponctuels
        </h3>
        <p style={S.allocDesc}>Assignez un montant mensuel aux revenus/dépenses ponctuels pour ce mois.</p>
        {nonRecurring.length === 0 ? <p style={S.empty}>Aucun élément ponctuel.</p> : (
          <div style={S.tblWrap}><table style={S.tbl}><thead><tr>
            {["Nom", "Type", "Compte", "Catégorie", `Montant (${MONTHS_SHORT[month]})`].map((h, i) => <th key={i} style={S.th}>{h}</th>)}
          </tr></thead><tbody>
            {nonRecurring.map(i => {
              const key = `${i.id}_${month}_amount`;
              const val = data.allocations[key] ?? 0;
              return (
                <tr key={i.id} style={S.tr}>
                  <td style={S.td}>{i.name}</td>
                  <td style={S.td}><span style={{ ...S.badge, ...(i.type === "revenue" ? { background: "rgba(16,185,129,.1)", color: "#0E7B52" } : { background: "rgba(239,68,68,.08)", color: "#DC3545" }) }}>{i.type === "revenue" ? "Revenu" : "Dépense"}</span></td>
                  <td style={S.td}><span style={{ ...S.badge, ...(i.account === "PRO" ? S.bPro : S.bPerso) }}>{i.account}</span></td>
                  <td style={S.td}><span style={{ ...S.catBadge, background: CAT_COLORS[i.category] || "#94A3B8" }}>{i.category}</span></td>
                  <td style={S.td}>
                    <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
                      <span style={{ color: "#64748B", fontSize: 12 }}>$</span>
                      <input type="number" style={{ ...S.inp, width: 90, padding: "5px 8px", fontSize: 12, fontFamily: "'JetBrains Mono',monospace" }} value={val || ""} placeholder="0" onChange={e => setAlloc(i.id, month, "amount", parseFloat(e.target.value) || 0)} />
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody></table></div>
        )}
      </div>
    </>
  );
}

/* ═══════════════════════════════ YEARLY VIEW ═══════════════════════════════ */
function YearlyTab({ data, save }) {
  const [viewMode, setViewMode] = useState("daily");
  const [filter, setFilter] = useState("ALL");
  const [jumpMonth, setJumpMonth] = useState(new Date().getMonth());
  const tableRef = useRef(null);
  const rowRefs = useRef({});
  const year = data.year;

  // Build day-by-day data
  const dailyData = useMemo(() => {
    const days = [];
    let balPro = data.startBalances.PRO || 0;
    let balPerso = data.startBalances.PERSO || 0;

    for (let m = 0; m < 12; m++) {
      const dim = daysInMonth(m, year);
      for (let d = 1; d <= dim; d++) {
        let incPro = 0, incPerso = 0;
        let autoExpPro = 0, autoExpPerso = 0;
        let unassignedExp = 0;
        let allocExpPro = 0, allocExpPerso = 0;

        data.items.forEach(item => {
          if (item.recurrence === "monthly" && item.dayOfMonth === d) {
            if (item.type === "revenue") {
              if (item.account === "PRO") incPro += item.amount;
              else if (item.account === "PERSO") incPerso += item.amount;
            } else {
              if (item.account === "UNASSIGNED") {
                const accKey = `${item.id}_${m}_account`;
                const amtKey = `${item.id}_${m}_amount`;
                const allocAcc = data.allocations[accKey] || "";
                const allocAmt = data.allocations[amtKey] ?? item.amount;
                if (allocAcc === "PRO") allocExpPro += allocAmt;
                else if (allocAcc === "PERSO") allocExpPerso += allocAmt;
                else unassignedExp += allocAmt;
              } else if (item.account === "PRO") autoExpPro += item.amount;
              else autoExpPerso += item.amount;
            }
          }
          // Non-recurring with allocation this month, place on day 1
          if ((!item.recurrence || item.recurrence === "none") && d === 1 && item.account !== "UNASSIGNED") {
            const amtKey = `${item.id}_${m}_amount`;
            const amt = data.allocations[amtKey] || 0;
            if (amt > 0) {
              if (item.type === "revenue") {
                if (item.account === "PRO") incPro += amt;
                else incPerso += amt;
              } else {
                if (item.account === "PRO") autoExpPro += amt;
                else autoExpPerso += amt;
              }
            }
          }
        });

        // Transfer support
        const tKey = `${year}-${pad(m + 1)}-${pad(d)}`;
        const transfer = data.transfers?.[tKey] || 0;

        balPro += incPro - autoExpPro - allocExpPro + (transfer < 0 ? transfer : 0) + (transfer > 0 ? 0 : 0);
        balPerso += incPerso - autoExpPerso - allocExpPerso - unassignedExp + (transfer > 0 ? transfer : 0) + (transfer < 0 ? 0 : 0);
        // Actually: transfer PRO->PERSO means PRO loses, PERSO gains
        // Let's simplify: positive transfer = PRO sends to PERSO
        if (transfer > 0) { balPro -= transfer; balPerso += transfer; }
        if (transfer < 0) { balPro += Math.abs(transfer); balPerso -= Math.abs(transfer); }

        days.push({
          date: `${year}-${pad(m + 1)}-${pad(d)}`,
          month: m, day: d,
          incPro, incPerso,
          autoExpPro, autoExpPerso,
          unassignedExp,
          allocExpPro, allocExpPerso,
          transfer,
          balPro, balPerso,
          total: balPro + balPerso,
          isFirstOfMonth: d === 1,
        });
      }
    }
    return days;
  }, [data, year]);

  // Monthly summary from daily
  const monthlyData = useMemo(() => {
    return Array.from({ length: 12 }, (_, m) => {
      const mDays = dailyData.filter(d => d.month === m);
      const last = mDays[mDays.length - 1];
      return {
        month: m,
        incPro: mDays.reduce((s, d) => s + d.incPro, 0),
        incPerso: mDays.reduce((s, d) => s + d.incPerso, 0),
        expPro: mDays.reduce((s, d) => s + d.autoExpPro + d.allocExpPro, 0),
        expPerso: mDays.reduce((s, d) => s + d.autoExpPerso + d.allocExpPerso + d.unassignedExp, 0),
        balPro: last?.balPro || 0,
        balPerso: last?.balPerso || 0,
        total: last?.total || 0,
      };
    });
  }, [dailyData]);

  const totalRev = monthlyData.reduce((s, m) => s + m.incPro + m.incPerso, 0);
  const totalExp = monthlyData.reduce((s, m) => s + m.expPro + m.expPerso, 0);
  const finalBal = monthlyData[11]?.total || 0;

  const jumpToMonth = (m) => {
    setJumpMonth(m);
    const firstDay = dailyData.findIndex(d => d.month === m);
    if (firstDay >= 0 && rowRefs.current[firstDay]) {
      rowRefs.current[firstDay].scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  const barData = monthlyData.map(m => ({
    name: MONTHS_SHORT[m.month],
    Revenus: filter === "PRO" ? m.incPro : filter === "PERSO" ? m.incPerso : m.incPro + m.incPerso,
    Dépenses: filter === "PRO" ? m.expPro : filter === "PERSO" ? m.expPerso : m.expPro + m.expPerso,
  }));

  return (
    <>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: 16, marginBottom: 12, flexWrap: "wrap", gap: 10 }}>
        <h2 style={S.secTitle}>Vue Annuelle {year}</h2>
        <div style={{ display: "flex", gap: 4, alignItems: "center" }}>
          {["daily", "monthly"].map(v => (
            <button key={v} style={{ ...S.fBtn, ...(viewMode === v ? S.fAct : {}) }} onClick={() => setViewMode(v)}>{v === "daily" ? "Jour / jour" : "Mois / mois"}</button>
          ))}
          <div style={{ width: 1, height: 20, background: "rgba(100,116,139,.2)", margin: "0 6px" }} />
          {["ALL", "PRO", "PERSO"].map(a => (
            <button key={a} style={{ ...S.fBtn, ...(filter === a ? S.fAct : {}) }} onClick={() => setFilter(a)}>{a === "ALL" ? "Tous" : a}</button>
          ))}
        </div>
      </div>

      <div style={{ display: "flex", gap: 12, marginBottom: 16, flexWrap: "wrap" }}>
        <SumCard label="Revenus annuels" value={totalRev} color="#0E7B52" />
        <SumCard label="Dépenses annuelles" value={totalExp} color="#DC3545" />
        <SumCard label="Solde fin d'année" value={finalBal} color={finalBal >= 0 ? "#0E7B52" : "#DC3545"} />
      </div>

      <div style={S.chartCard}>
        <ResponsiveContainer width="100%" height={200}>
          <BarChart data={barData} barGap={2}>
            <XAxis dataKey="name" tick={{ fill: "#6B7280", fontSize: 10, fontFamily: "'IBM Plex Sans',sans-serif" }} axisLine={false} tickLine={false} />
            <YAxis tick={{ fill: "#6B7280", fontSize: 10 }} axisLine={false} tickLine={false} />
            <Tooltip contentStyle={S.ttip} formatter={v => fmt(v)} />
            <Bar dataKey="Revenus" fill="#10B981" radius={[4, 4, 0, 0]} />
            <Bar dataKey="Dépenses" fill="#EF4444" radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>

      {viewMode === "daily" && (
        <>
          <div style={{ display: "flex", gap: 4, flexWrap: "wrap", margin: "14px 0 10px" }}>
            {MONTHS_SHORT.map((m, i) => (
              <button key={i} style={{ ...S.jumpBtn, ...(jumpMonth === i ? { background: "rgba(16,130,90,.1)", color: "#0E7B52" } : {}) }} onClick={() => jumpToMonth(i)}>{m}</button>
            ))}
          </div>
          <div ref={tableRef} style={{ ...S.tblWrap, maxHeight: 520, overflowY: "auto" }}>
            <table style={{ ...S.tbl, fontSize: 11 }}>
              <thead style={{ position: "sticky", top: 0, zIndex: 2 }}>
                <tr>
                  {["Date", "Jour", "Revenu PRO", "Revenu PERSO", "Dépenses PRO", "Dépenses PERSO", "Non assigné", "Solde PRO", "Solde PERSO", "Total"].map((h, i) => (
                    <th key={i} style={{ ...S.th, fontSize: 10, padding: "7px 8px", background: "#E8E4DF" }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {dailyData.map((row, idx) => {
                  const hasActivity = row.incPro || row.incPerso || row.autoExpPro || row.autoExpPerso || row.unassignedExp || row.allocExpPro || row.allocExpPerso;
                  const totalExpPro = row.autoExpPro + row.allocExpPro;
                  const totalExpPerso = row.autoExpPerso + row.allocExpPerso + row.unassignedExp;
                  return (
                    <tr key={idx} ref={el => rowRefs.current[idx] = el} style={{
                      ...S.tr,
                      ...(row.isFirstOfMonth ? { borderTop: "2px solid rgba(16,130,90,.2)" } : {}),
                      ...(hasActivity ? { background: "rgba(16,130,90,.03)" } : {}),
                    }}>
                      <td style={{ ...S.td, padding: "5px 8px", fontFamily: "'JetBrains Mono',monospace", fontSize: 11, color: row.isFirstOfMonth ? "#0E7B52" : "#6B7280" }}>{row.date}</td>
                      <td style={{ ...S.td, padding: "5px 8px", textAlign: "center", color: "#9CA3AF" }}>{row.day}</td>
                      <td style={{ ...S.td, padding: "5px 8px", fontFamily: "'JetBrains Mono',monospace", color: row.incPro ? "#0E7B52" : "#D5D0CB" }}>{row.incPro ? fmt(row.incPro) : "$0"}</td>
                      <td style={{ ...S.td, padding: "5px 8px", fontFamily: "'JetBrains Mono',monospace", color: row.incPerso ? "#0E7B52" : "#D5D0CB" }}>{row.incPerso ? fmt(row.incPerso) : "$0"}</td>
                      <td style={{ ...S.td, padding: "5px 8px", fontFamily: "'JetBrains Mono',monospace", color: totalExpPro ? "#DC3545" : "#D5D0CB" }}>{totalExpPro ? fmt(-totalExpPro) : "$0"}</td>
                      <td style={{ ...S.td, padding: "5px 8px", fontFamily: "'JetBrains Mono',monospace", color: totalExpPerso ? "#DC3545" : "#D5D0CB" }}>{totalExpPerso ? fmt(-totalExpPerso) : "$0"}</td>
                      <td style={{ ...S.td, padding: "5px 8px", fontFamily: "'JetBrains Mono',monospace", color: row.unassignedExp ? "#D97706" : "#D5D0CB" }}>{row.unassignedExp ? fmt(-row.unassignedExp) : "$0"}</td>
                      <td style={{ ...S.td, padding: "5px 8px", fontFamily: "'JetBrains Mono',monospace", fontWeight: 600, color: row.balPro >= 0 ? "#0E7B52" : "#DC3545", background: row.balPro < 0 ? "rgba(220,53,69,.06)" : "transparent" }}>{fmt(row.balPro)}</td>
                      <td style={{ ...S.td, padding: "5px 8px", fontFamily: "'JetBrains Mono',monospace", fontWeight: 600, color: row.balPerso >= 0 ? "#0E7B52" : "#DC3545", background: row.balPerso < 0 ? "rgba(220,53,69,.06)" : "transparent" }}>{fmt(row.balPerso)}</td>
                      <td style={{ ...S.td, padding: "5px 8px", fontFamily: "'JetBrains Mono',monospace", fontWeight: 700, color: row.total >= 0 ? "#1E293B" : "#DC3545", background: row.total < 0 ? "rgba(220,53,69,.06)" : "rgba(16,130,90,.04)" }}>{fmt(row.total)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </>
      )}

      {viewMode === "monthly" && (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(220px,1fr))", gap: 10, marginTop: 14 }}>
          {monthlyData.map((m, i) => {
            const net = (m.incPro + m.incPerso) - (m.expPro + m.expPerso);
            return (
              <div key={i} style={S.mCard}>
                <div style={{ fontSize: 14, fontWeight: 700, color: "#1E293B", marginBottom: 10 }}>{FULL_MONTHS[i]}</div>
                <Row label="Entrées" value={fmt(m.incPro + m.incPerso)} color="#0E7B52" />
                <Row label="Sorties" value={fmt(-(m.expPro + m.expPerso))} color="#DC3545" />
                <div style={{ height: 1, background: "rgba(0,0,0,.06)", margin: "6px 0" }} />
                <Row label="Net" value={(net >= 0 ? "+" : "") + fmt(net).replace("$", "$")} color={net >= 0 ? "#0E7B52" : "#DC3545"} bold />
                <div style={{ marginTop: 8, padding: "6px 8px", borderRadius: 6, background: m.total >= 0 ? "rgba(16,130,90,.06)" : "rgba(220,53,69,.06)", display: "flex", justifyContent: "space-between" }}>
                  <span style={{ fontSize: 11, color: "#6B7280" }}>Solde</span>
                  <span style={{ fontFamily: "'JetBrains Mono',monospace", fontWeight: 700, fontSize: 13, color: m.total >= 0 ? "#0E7B52" : "#DC3545" }}>{fmt(m.total)}</span>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </>
  );
}

function SumCard({ label, value, color }) {
  return (
    <div style={{ flex: 1, minWidth: 160, background: "#fff", borderRadius: 10, padding: "14px 16px", borderLeft: `3px solid ${color}`, border: "1px solid rgba(0,0,0,.06)", boxShadow: "0 1px 3px rgba(0,0,0,.04)" }}>
      <span style={{ display: "block", fontSize: 11, color: "#6B7280", fontWeight: 500, marginBottom: 4 }}>{label}</span>
      <span style={{ display: "block", fontSize: 18, fontWeight: 700, fontFamily: "'JetBrains Mono',monospace", color }}>{fmt(value)}</span>
    </div>
  );
}

function Row({ label, value, color, bold }) {
  return (
    <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 3 }}>
      <span style={{ fontSize: 12, color: "#6B7280" }}>{label}</span>
      <span style={{ fontFamily: "'JetBrains Mono',monospace", fontSize: 12, fontWeight: bold ? 700 : 600, color }}>{value}</span>
    </div>
  );
}

/* ═══════════════════════════════ STYLES ═══════════════════════════════ */
const S = {
  app: { fontFamily: "'IBM Plex Sans',sans-serif", background: "#EDEAE5", minHeight: "100vh", color: "#1E293B" },
  header: { display: "flex", justifyContent: "space-between", alignItems: "center", padding: "20px 20px 14px", borderBottom: "1px solid rgba(0,0,0,.06)" },
  logo: { width: 40, height: 40, borderRadius: 10, background: "rgba(16,130,90,.08)", border: "1px solid rgba(16,130,90,.15)", display: "flex", alignItems: "center", justifyContent: "center" },
  title: { margin: 0, fontSize: 19, fontWeight: 700, letterSpacing: "-.02em", color: "#1E293B" },
  sub: { margin: 0, fontSize: 11, color: "#6B7280", letterSpacing: ".03em", fontWeight: 500 },
  yrBtn: { background: "rgba(0,0,0,.04)", border: "1px solid rgba(0,0,0,.08)", color: "#6B7280", borderRadius: 6, padding: "4px 10px", cursor: "pointer", fontSize: 14, fontWeight: 600, lineHeight: 1 },
  yrLabel: { fontFamily: "'JetBrains Mono',monospace", fontSize: 15, fontWeight: 700, color: "#1E293B", minWidth: 44, textAlign: "center" },
  nav: { display: "flex", gap: 2, padding: "10px 20px", borderBottom: "1px solid rgba(0,0,0,.04)" },
  navBtn: { background: "none", border: "none", color: "#6B7280", padding: "8px 16px", borderRadius: 8, cursor: "pointer", fontSize: 13, fontWeight: 500, fontFamily: "'IBM Plex Sans',sans-serif", transition: "all .15s" },
  navAct: { background: "rgba(16,130,90,.08)", color: "#0E7B52", fontWeight: 600 },
  balRow: { display: "flex", gap: 12, margin: "16px 0 20px" },
  balCard: { flex: 1, background: "#fff", borderRadius: 10, padding: "14px 16px", border: "1px solid rgba(0,0,0,.06)", boxShadow: "0 1px 3px rgba(0,0,0,.04)" },
  balLabel: { fontSize: 12, color: "#6B7280", fontWeight: 500, display: "block", marginBottom: 8 },
  dollar: { color: "#0E7B52", fontWeight: 700, fontSize: 16, fontFamily: "'JetBrains Mono',monospace" },
  balInput: { background: "rgba(0,0,0,.03)", border: "1px solid rgba(0,0,0,.08)", borderRadius: 6, padding: "7px 10px", color: "#1E293B", fontSize: 15, fontFamily: "'JetBrains Mono',monospace", fontWeight: 600, width: "100%", outline: "none" },
  secTitle: { fontSize: 16, fontWeight: 700, margin: 0, color: "#1E293B" },
  addBtn: { background: "rgba(16,130,90,.08)", border: "1px solid rgba(16,130,90,.15)", color: "#0E7B52", padding: "7px 16px", borderRadius: 8, cursor: "pointer", fontSize: 12, fontWeight: 600, fontFamily: "'IBM Plex Sans',sans-serif", transition: "all .15s" },
  tblWrap: { overflowX: "auto", borderRadius: 10, border: "1px solid rgba(0,0,0,.06)", background: "#fff" },
  tbl: { width: "100%", borderCollapse: "collapse", fontSize: 12 },
  th: { textAlign: "left", padding: "8px 12px", color: "#6B7280", fontWeight: 600, fontSize: 10, textTransform: "uppercase", letterSpacing: ".05em", background: "rgba(0,0,0,.02)", borderBottom: "1px solid rgba(0,0,0,.06)" },
  tr: { borderBottom: "1px solid rgba(0,0,0,.04)", transition: "background .1s" },
  td: { padding: "8px 12px", verticalAlign: "middle" },
  badge: { padding: "2px 8px", borderRadius: 5, fontSize: 10, fontWeight: 600, letterSpacing: ".03em" },
  bPro: { background: "rgba(99,102,241,.08)", color: "#6366F1" },
  bPerso: { background: "rgba(217,119,6,.08)", color: "#D97706" },
  badgeUn: { padding: "2px 8px", borderRadius: 5, fontSize: 10, fontWeight: 600, background: "rgba(217,119,6,.08)", color: "#D97706", border: "1px dashed rgba(217,119,6,.25)" },
  catBadge: { padding: "2px 8px", borderRadius: 5, fontSize: 10, fontWeight: 600, color: "#fff" },
  iBtn: { background: "none", border: "none", cursor: "pointer", fontSize: 13, padding: "2px 4px" },
  empty: { color: "#9CA3AF", fontSize: 13, textAlign: "center", padding: 24, background: "rgba(0,0,0,.02)", borderRadius: 10, border: "1px dashed rgba(0,0,0,.08)" },
  overlay: { position: "fixed", inset: 0, background: "rgba(0,0,0,.35)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 1000, backdropFilter: "blur(6px)" },
  modal: { background: "#F8F6F3", borderRadius: 14, padding: 24, width: "92%", maxWidth: 480, border: "1px solid rgba(0,0,0,.08)", boxShadow: "0 20px 60px rgba(0,0,0,.15)" },
  modalTitle: { margin: "0 0 18px", fontSize: 16, fontWeight: 700, color: "#1E293B" },
  formGrid: { display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 },
  label: { display: "flex", flexDirection: "column", gap: 4, fontSize: 11, fontWeight: 600, color: "#6B7280" },
  inp: { background: "#fff", border: "1px solid rgba(0,0,0,.1)", borderRadius: 6, padding: "8px 10px", color: "#1E293B", fontSize: 13, fontFamily: "'IBM Plex Sans',sans-serif", outline: "none" },
  cBtn: { background: "rgba(0,0,0,.05)", border: "none", color: "#6B7280", padding: "8px 18px", borderRadius: 8, cursor: "pointer", fontSize: 12, fontWeight: 600, fontFamily: "'IBM Plex Sans',sans-serif" },
  sBtn: { background: "#0E7B52", border: "none", color: "#fff", padding: "8px 20px", borderRadius: 8, cursor: "pointer", fontSize: 12, fontWeight: 700, fontFamily: "'IBM Plex Sans',sans-serif", boxShadow: "0 2px 8px rgba(16,130,90,.2)" },
  chartCard: { background: "#fff", borderRadius: 10, padding: "14px 12px", border: "1px solid rgba(0,0,0,.06)", marginBottom: 10, boxShadow: "0 1px 3px rgba(0,0,0,.03)" },
  chartT: { fontSize: 12, fontWeight: 600, color: "#6B7280", margin: "0 0 10px" },
  ttip: { background: "#fff", border: "1px solid rgba(0,0,0,.08)", borderRadius: 8, color: "#1E293B", fontFamily: "'IBM Plex Sans',sans-serif", fontSize: 12, boxShadow: "0 4px 12px rgba(0,0,0,.08)" },
  allocSection: { background: "#fff", borderRadius: 12, padding: "16px", border: "1px solid rgba(0,0,0,.06)", boxShadow: "0 1px 3px rgba(0,0,0,.03)" },
  allocSTitle: { fontSize: 14, fontWeight: 700, color: "#1E293B", margin: "0 0 4px", display: "flex", alignItems: "center" },
  allocDesc: { fontSize: 12, color: "#6B7280", margin: "0 0 14px", lineHeight: 1.5 },
  miniBtn: { padding: "4px 10px", borderRadius: 6, border: "none", cursor: "pointer", fontSize: 10, fontWeight: 700, fontFamily: "'IBM Plex Sans',sans-serif" },
  fBtn: { background: "rgba(0,0,0,.04)", border: "1px solid rgba(0,0,0,.06)", color: "#6B7280", padding: "6px 12px", borderRadius: 6, cursor: "pointer", fontSize: 11, fontWeight: 600, fontFamily: "'IBM Plex Sans',sans-serif" },
  fAct: { background: "rgba(16,130,90,.08)", color: "#0E7B52", borderColor: "rgba(16,130,90,.15)" },
  jumpBtn: { background: "rgba(0,0,0,.03)", border: "1px solid rgba(0,0,0,.06)", color: "#6B7280", padding: "4px 10px", borderRadius: 5, cursor: "pointer", fontSize: 11, fontWeight: 600, fontFamily: "'IBM Plex Sans',sans-serif" },
  mCard: { background: "#fff", borderRadius: 10, padding: "12px 14px", border: "1px solid rgba(0,0,0,.06)", transition: "all .15s", boxShadow: "0 1px 3px rgba(0,0,0,.03)" },
};
