import { StrictMode, useEffect, useState } from 'react'
import type { FormEvent, ReactNode } from 'react'
import { createRoot } from 'react-dom/client'
import Dexie, { type Table } from 'dexie'
import { readReceipt, type ReceiptFields } from './receiptOcr'
import './style.css'

type Page = 'Inicio' | 'Movimientos' | 'Presupuesto' | 'Comprobantes'
type Kind = 'Gasto' | 'Ingreso'
type Method = 'Efectivo' | 'Tarjeta' | 'Transferencia'
type Profile = { cash: number; bank: number; budget: number | null; savingsGoal: number | null }
type Movement = { id: number; title: string; category: string; date: string; method: Method; notes: string; amount: number; kind: Kind }

class MoneyDatabase extends Dexie {
  settings!: Table<{ id: string; value: Profile }>
  movements!: Table<Movement, number>
  sharedFiles!: Table<{ id?: number; file: Blob; name: string; type: string }, number>
  constructor() { super('moneytrack'); this.version(1).stores({ settings: 'id', movements: 'id,date,kind', sharedFiles: '++id' }) }
}
const database = new MoneyDatabase()

const pages: { name: Page; icon: string }[] = [
  { name: 'Inicio', icon: 'grid' },
  { name: 'Movimientos', icon: 'arrows' },
  { name: 'Presupuesto', icon: 'wallet' },
  { name: 'Comprobantes', icon: 'receipt' },
]
const categories = ['Comida', 'Transporte', 'Entretenimiento', 'Servicios', 'Hogar', 'Salud', 'Otros']

function Icon({ name, size = 19 }: { name: string; size?: number }) {
  const common = { width: size, height: size, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const, 'aria-hidden': true as const }
  const icons: Record<string, ReactNode> = {
    grid: <><rect x="3.5" y="3.5" width="7" height="7" rx="1.5"/><rect x="13.5" y="3.5" width="7" height="7" rx="1.5"/><rect x="3.5" y="13.5" width="7" height="7" rx="1.5"/><rect x="13.5" y="13.5" width="7" height="7" rx="1.5"/></>,
    arrows: <><path d="M7 7h11l-3-3M17 17H6l3 3"/><path d="m18 7-3 3m-9 7 3-3"/></>,
    receipt: <><path d="M6 3.5h12v17l-3-2-3 2-3-2-3 2z"/><path d="M9 8h6M9 12h6"/></>,
    wallet: <><rect x="3" y="5" width="18" height="15" rx="2.5"/><path d="M3 9h18m-5 5h2"/><path d="M6 5V4a2 2 0 0 1 2-2h9"/></>,
    plus: <path d="M12 5v14M5 12h14"/>,
    lock: <><rect x="4.5" y="10" width="15" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/></>,
    close: <path d="m6 6 12 12M18 6 6 18"/>,
    chevron: <path d="m9 18 6-6-6-6"/>,
  }
  return <svg {...common}>{icons[name] ?? icons.grid}</svg>
}

function money(amount: number) {
  return new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN' }).format(amount)
}

function App() {
  const [page, setPage] = useState<Page>('Inicio')
  const [profile, setProfile] = useState<Profile | null>(null)
  const [setup, setSetup] = useState({ cash: '', bank: '', budget: '', savingsGoal: '' })
  const [hasBudget, setHasBudget] = useState(false)
  const [movements, setMovements] = useState<Movement[]>([])
  const [movementOpen, setMovementOpen] = useState(false)
  const [form, setForm] = useState({ title: '', amount: '', kind: 'Gasto' as Kind, category: 'Comida', date: new Date().toISOString().slice(0, 10), method: 'Efectivo' as Method, notes: '' })
  const [receipt, setReceipt] = useState<ReceiptFields | null>(null)
  const [ocrProgress, setOcrProgress] = useState<number | null>(null)
  const [receiptError, setReceiptError] = useState('')

  useEffect(() => {
    void (async () => {
      const saved = await database.settings.get('profile')
      const savedMovements = await database.movements.orderBy('date').reverse().toArray()
      if (saved) setProfile(saved.value)
      setMovements(savedMovements)
      const shared = await database.sharedFiles.toArray()
      if (shared[0]) { await database.sharedFiles.clear(); setPage('Comprobantes'); void importReceipt(new File([shared[0].file], shared[0].name, { type: shared[0].type })) }
    })()
    if (import.meta.env.PROD && 'serviceWorker' in navigator) {
      void navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`).catch(() => undefined)
    }
  }, [])

  useEffect(() => { if (profile) void database.settings.put({ id: 'profile', value: profile }) }, [profile])
  useEffect(() => { void database.movements.bulkPut(movements) }, [movements])

  async function importReceipt(file?: File) {
    if (!file) return
    setReceiptError('')
    setReceipt(null)
    setOcrProgress(0)
    try { setReceipt(await readReceipt(file, setOcrProgress)) }
    catch { setReceiptError('No se pudo leer el archivo. Prueba con una foto más nítida o un PDF con texto visible.') }
    finally { setOcrProgress(null) }
  }

  function addReceiptAsExpense() {
    if (!receipt || !Number(receipt.total)) return
    setForm({ ...form, title: receipt.merchant || 'Compra', amount: receipt.total, date: receipt.date ? (() => { const p = receipt.date.split(/[/-]/); return p.length === 3 ? `${p[2].length === 2 ? `20${p[2]}` : p[2]}-${p[1].padStart(2,'0')}-${p[0].padStart(2,'0')}` : new Date().toISOString().slice(0,10) })() : new Date().toISOString().slice(0,10), kind: 'Gasto' })
    setReceipt(null); setMovementOpen(true)
  }

  function finishSetup(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setProfile({
      cash: Number(setup.cash || 0),
      bank: Number(setup.bank || 0),
      budget: hasBudget && setup.budget ? Number(setup.budget) : null,
      savingsGoal: setup.savingsGoal ? Number(setup.savingsGoal) : null,
    })
  }

  function saveMovement(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const amount = Number(form.amount)
    if (!form.title.trim() || !Number.isFinite(amount) || amount <= 0) return
    setMovements((current) => [{
      ...form, id: Date.now(), title: form.title.trim(), amount,
      date: form.date || new Date().toISOString().slice(0, 10),
    }, ...current])
    setForm({ title: '', amount: '', kind: 'Gasto', category: 'Comida', date: new Date().toISOString().slice(0, 10), method: 'Efectivo', notes: '' })
    setMovementOpen(false)
  }

  function saveBudget(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const amount = Number(new FormData(event.currentTarget).get('budget'))
    if (profile && Number.isFinite(amount) && amount > 0) setProfile({ ...profile, budget: amount })
  }

  if (!profile) {
    const previewTotal = Number(setup.cash || 0) + Number(setup.bank || 0)
    return <main className="setup-page">
      <a className="brand setup-brand" href="#inicio" aria-label="MoneyTrack">
        <span className="brand-mark"><span/></span><span>moneytrack</span>
      </a>
      <div className="setup-wrap">
        <div className="setup-intro"><span className="step-label">CONFIGURACIÓN INICIAL</span><h1>Conoce tu dinero</h1><p>Empecemos con una idea clara de lo que tienes y lo que quieres organizar.</p></div>
        <form className="setup-card" onSubmit={finishSetup}>
          <fieldset className="money-fields"><legend>¿Cuánto dinero tienes actualmente?</legend><p>El total se calcula con tu efectivo y tus cuentas.</p><div className="setup-inputs"><label>Efectivo<input type="number" min="0" step="0.01" inputMode="decimal" placeholder="$ 0.00" value={setup.cash} onChange={(event) => setSetup((current) => ({ ...current, cash: event.target.value }))} required/></label><label>En cuentas bancarias<input type="number" min="0" step="0.01" inputMode="decimal" placeholder="$ 0.00" value={setup.bank} onChange={(event) => setSetup((current) => ({ ...current, bank: event.target.value }))} required/></label></div><div className="total-preview"><span>Dinero total</span><strong>{money(previewTotal)}</strong></div></fieldset>
          <fieldset className="budget-question"><legend>¿Tienes un presupuesto mensual?</legend><div className="choice-row"><button type="button" className={hasBudget ? 'choice selected' : 'choice'} aria-pressed={hasBudget} onClick={() => setHasBudget(true)}>Sí, tengo uno</button><button type="button" className={!hasBudget ? 'choice selected' : 'choice'} aria-pressed={!hasBudget} onClick={() => { setHasBudget(false); setSetup((current) => ({ ...current, budget: '' })) }}>Todavía no</button></div>{hasBudget && <label className="conditional-field">¿Cuánto quieres gastar al mes?<input type="number" min="0.01" step="0.01" inputMode="decimal" placeholder="$ 0.00" value={setup.budget} onChange={(event) => setSetup((current) => ({ ...current, budget: event.target.value }))} required/></label>}<small>El presupuesto organiza tus gastos; no se suma a tu dinero total.</small></fieldset>
          <label className="savings-field">¿Quieres reservar algo para ahorrar? <span>Opcional</span><input type="number" min="0.01" step="0.01" inputMode="decimal" placeholder="Puedes dejarlo vacío" value={setup.savingsGoal} onChange={(event) => setSetup((current) => ({ ...current, savingsGoal: event.target.value }))}/></label>
          <button className="primary-button setup-submit" type="submit">Continuar <Icon name="chevron" size={16}/></button>
          <p className="temporary-note"><Icon name="lock" size={13}/> Prototipo: estos datos no se guardan al cerrar la página.</p>
        </form>
      </div>
    </main>
  }

  const currentCash = profile.cash + movements.reduce((sum, item) => item.method === 'Efectivo' ? sum + (item.kind === 'Ingreso' ? item.amount : -item.amount) : sum, 0)
  const currentBank = profile.bank + movements.reduce((sum, item) => item.method !== 'Efectivo' ? sum + (item.kind === 'Ingreso' ? item.amount : -item.amount) : sum, 0)
  const balance = currentCash + currentBank
  const expenses = movements.filter((item) => item.kind === 'Gasto').reduce((sum, item) => sum + item.amount, 0)
  const copy: Record<Page, [string, string]> = {
    Inicio: ['Tu dinero, en un vistazo', 'Aquí puedes ver tu balance y lo que has registrado.'],
    Movimientos: ['Movimientos', 'Tus ingresos y gastos, en orden.'],
    Presupuesto: ['Presupuesto mensual', 'Define cuánto quieres destinar a tus gastos.'],
    Comprobantes: ['Comprobantes', 'Agrega un ticket para asociarlo a un gasto.'],
  }

  return <div className="app-shell">
    <aside className="sidebar">
      <a className="brand" href="#inicio" onClick={() => setPage('Inicio')} aria-label="MoneyTrack, inicio"><span className="brand-mark"><span/></span><span>moneytrack</span></a>
      <div className="menu-label">MENÚ</div>
      <nav className="side-nav" aria-label="Navegación principal">{pages.map((item) => <button key={item.name} className={`nav-item ${page === item.name ? 'active' : ''}`} onClick={() => setPage(item.name)}><Icon name={item.icon}/><span>{item.name}</span></button>)}</nav>
    </aside>
    <main className="main-area"><div className="content-wrap">
      <div className="page-heading"><div><h1>{copy[page][0]}</h1><p>{copy[page][1]}</p></div>{(page === 'Inicio' || page === 'Movimientos') && <button className="primary-button" onClick={() => setMovementOpen(true)}><Icon name="plus" size={17}/> Agregar gasto</button>}</div>

      {page === 'Inicio' && <>
        <section className="balance-card"><div><span className="balance-label">DINERO TOTAL</span><strong className="balance-amount">{money(balance)}</strong><span className="balance-caption">Lo que tienes disponible ahora</span></div><div className="balance-breakdown"><div><span>Efectivo</span><strong>{money(currentCash)}</strong></div><div><span>Cuentas</span><strong>{money(currentBank)}</strong></div></div></section>
        <section className="budget-card"><div><span className="budget-heading">Presupuesto de este mes</span>{profile.budget === null ? <p>Aún no tienes uno. Puedes agregarlo cuando quieras.</p> : <p>{money(expenses)} gastados de {money(profile.budget)}</p>}</div><button className="text-button" onClick={() => setPage('Presupuesto')}>{profile.budget === null ? 'Definir' : 'Editar'}</button></section>
        <MovementList movements={movements.slice(0, 5)} onAdd={() => setMovementOpen(true)} simpleTitle/>
      </>}

      {page === 'Movimientos' && <MovementList movements={movements} onAdd={() => setMovementOpen(true)}/>}

      {page === 'Presupuesto' && <section className="simple-card"><div className="simple-icon"><Icon name="wallet" size={22}/></div><h2>{profile.budget === null ? '¿Cuánto quieres gastar al mes?' : 'Tu presupuesto mensual'}</h2><p>El presupuesto es un límite para organizar tus gastos. No se añade a tu balance.</p><form className="budget-form" onSubmit={saveBudget}><label htmlFor="budget-input">Cantidad (MXN)</label><div><span>$</span><input id="budget-input" name="budget" type="number" min="0.01" step="0.01" placeholder={profile.budget?.toString() ?? '0.00'} required/><button className="primary-button">Guardar</button></div></form></section>}

      {page === 'Comprobantes' && <section className="simple-card"><div className="simple-icon"><Icon name="receipt" size={22}/></div><h2>Tickets y comprobantes</h2><p>Elige una foto o PDF. El reconocimiento se procesa en este dispositivo; revisa los datos antes de registrarlos.</p><label className="secondary-button receipt-picker">Elegir foto o PDF<input type="file" accept="image/*,application/pdf" capture="environment" onChange={(event) => void importReceipt(event.target.files?.[0])}/></label>{ocrProgress !== null && <p>Analizando ticket… {ocrProgress}%</p>}{receiptError && <p role="alert">{receiptError}</p>}{receipt && <div className="receipt-review"><label>Establecimiento<input value={receipt.merchant} onChange={(event) => setReceipt({ ...receipt, merchant: event.target.value })}/></label><label>Fecha<input value={receipt.date} onChange={(event) => setReceipt({ ...receipt, date: event.target.value })} placeholder="dd/mm/aaaa"/></label><label>Total (MXN)<input type="number" min="0" step="0.01" value={receipt.total} onChange={(event) => setReceipt({ ...receipt, total: event.target.value })}/></label><details><summary>Texto reconocido (puedes corregirlo manualmente)</summary><textarea value={receipt.text} onChange={(event) => setReceipt({ ...receipt, text: event.target.value })}/></details><button className="primary-button" onClick={addReceiptAsExpense} disabled={!Number(receipt.total)}>Revisar y registrar gasto</button></div>}</section>}
      <footer className="page-footer"><Icon name="lock" size={13}/> Prototipo personal · sin cuenta ni servicios externos</footer>
    </div></main>

    {movementOpen && <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) setMovementOpen(false) }}><section className="modal" role="dialog" aria-modal="true" aria-labelledby="modal-title"><div className="modal-header"><div><span className="step-label">REGISTRO MANUAL</span><h2 id="modal-title">Agregar gasto</h2></div><button className="icon-button" onClick={() => setMovementOpen(false)} aria-label="Cerrar"><Icon name="close"/></button></div><div className="type-switch"><button className={form.kind === 'Gasto' ? 'selected' : ''} onClick={() => setForm({ ...form, kind: 'Gasto' })}>Gasto</button><button className={form.kind === 'Ingreso' ? 'selected' : ''} onClick={() => setForm({ ...form, kind: 'Ingreso' })}>Ingreso</button></div><form onSubmit={saveMovement}><label>Nombre o descripción<input autoFocus value={form.title} onChange={(event) => setForm({ ...form, title: event.target.value })} placeholder="Ej. Supermercado" required/></label><div className="form-row"><label>Cantidad (MXN)<input type="number" min="0.01" step="0.01" inputMode="decimal" value={form.amount} onChange={(event) => setForm({ ...form, amount: event.target.value })} placeholder="0.00" required/></label><label>Categoría<select value={form.category} onChange={(event) => setForm({ ...form, category: event.target.value })}>{categories.map((category) => <option key={category}>{category}</option>)}</select></label></div><div className="form-row"><label>Fecha<input type="date" value={form.date} onChange={(event) => setForm({ ...form, date: event.target.value })} required/></label><label>Método de pago<select value={form.method} onChange={(event) => setForm({ ...form, method: event.target.value as Method })}>{(['Efectivo', 'Tarjeta', 'Transferencia'] as Method[]).map((method) => <option key={method}>{method}</option>)}</select></label></div><label>Notas <span className="optional-label">Opcional</span><input value={form.notes} onChange={(event) => setForm({ ...form, notes: event.target.value })} placeholder="Agrega un detalle si lo necesitas"/></label><p className="modal-note"><Icon name="lock" size={13}/> Por ahora, se conserva sólo mientras esta página está abierta.</p><div className="modal-actions"><button type="button" className="secondary-button" onClick={() => setMovementOpen(false)}>Cancelar</button><button type="submit" className="primary-button">Guardar</button></div></form></section></div>}
  </div>
}

function MovementList({ movements, onAdd, simpleTitle = false }: { movements: Movement[]; onAdd: () => void; simpleTitle?: boolean }) {
  return <section className="movements-card"><div className="panel-heading"><div><h2>{simpleTitle ? 'Últimos movimientos' : 'Todos los movimientos'}</h2><p>{movements.length ? `${movements.length} en esta sesión` : 'Aquí aparecerán tus ingresos y gastos.'}</p></div></div>{movements.length === 0 ? <div className="empty-row"><span className="empty-icon"><Icon name="arrows" size={18}/></span><span><strong>Aún no hay movimientos</strong><small>Cuando registres uno, lo verás aquí.</small></span>{!simpleTitle && <button className="secondary-button" onClick={onAdd}>Agregar</button>}</div> : <div className="movement-list">{movements.map((item) => <div className="movement-row" key={item.id}><span className={`movement-mark ${item.kind === 'Ingreso' ? 'income' : ''}`}>{item.kind === 'Ingreso' ? '+' : '−'}</span><span className="movement-name"><strong>{item.title}</strong><small>{item.category} · {item.method} · {item.date}</small></span><strong className={`movement-amount ${item.kind === 'Ingreso' ? 'income' : ''}`}>{item.kind === 'Ingreso' ? '+' : '−'}{money(item.amount)}</strong></div>)}</div>}</section>
}

createRoot(document.getElementById('root')!).render(<StrictMode><App/></StrictMode>)

