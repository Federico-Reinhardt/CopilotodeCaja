'use client'
import { useEffect, useState, useCallback } from 'react'
import { formatCurrency, formatDate } from '@/lib/utils'
import { format } from 'date-fns'

// ─── Monto Input con formato argentino (1.000.000,00) ─────────────────────────

function rawToDisplay(raw: string): string {
  if (!raw) return ''
  const n = parseFloat(raw)
  if (isNaN(n)) return ''
  return new Intl.NumberFormat('es-AR', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(n)
}

function MontoInput({
  value,
  onChange,
  required,
}: {
  value: string
  onChange: (raw: string) => void
  required?: boolean
}) {
  const [display, setDisplay] = useState(() => rawToDisplay(value))

  // Cuando se abre el modal de edición el value viene precargado
  useEffect(() => {
    setDisplay(rawToDisplay(value))
  }, []) // solo al montar

  function handleChange(e: React.ChangeEvent<HTMLInputElement>) {
    const input = e.target.value

    // Mantener solo dígitos y coma
    const onlyValid = input.replace(/[^\d,]/g, '')

    // Separar parte entera y decimal (máximo 2 dígitos decimales)
    const parts = onlyValid.split(',')
    const intPart = parts[0]
    const decPart = parts.length > 1 ? parts.slice(1).join('').slice(0, 2) : null

    // Formatear la parte entera con puntos como separador de miles
    const intFormatted = intPart
      ? intPart.replace(/\B(?=(\d{3})+(?!\d))/g, '.')
      : ''

    const newDisplay =
      decPart !== null ? `${intFormatted},${decPart}` : intFormatted
    setDisplay(newDisplay)

    // Guardar el valor numérico puro como string
    const rawFloat = decPart !== null ? `${intPart}.${decPart}` : intPart
    const n = parseFloat(rawFloat)
    onChange(isNaN(n) ? '' : n.toString())
  }

  function handleBlur() {
    // Al salir del campo, normalizar a formato completo con 2 decimales
    setDisplay(rawToDisplay(value))
  }

  return (
    <input
      type="text"
      inputMode="numeric"
      className="input font-mono"
      placeholder="0,00"
      value={display}
      onChange={handleChange}
      onBlur={handleBlur}
      required={required}
    />
  )
}

// ─── Types ────────────────────────────────────────────────────────────────────

interface Movimiento {
  id: string; tipo: string; es_ingreso: boolean; descripcion: string
  monto: number; fecha: string; estado: string; observaciones: string | null
}

interface Cheque {
  id: string; tipo: string; numero: string; banco: string; monto: number
  fecha_emision: string; fecha_vto: string; contraparte: string
  estado: string; observaciones: string | null
}

interface Costo {
  id: string; tipo: string; descripcion: string; categoria: string
  monto: number; frecuencia: string | null; fecha: string; activo: boolean
}

type Tab = 'cobros' | 'pagos' | 'cheques' | 'costos'
type ModalMode = 'create' | 'edit'

// ─── Badge helpers ────────────────────────────────────────────────────────────

const ESTADO_BADGE: Record<string, string> = {
  pendiente: 'bg-yellow-100 text-yellow-700',
  confirmado: 'bg-green-100 text-green-700',
  vencido: 'bg-red-100 text-red-700',
  anulado: 'bg-gray-100 text-gray-500',
  acreditado: 'bg-green-100 text-green-700',
  depositado: 'bg-teal-100 text-teal-700',
  rechazado: 'bg-red-100 text-red-700',
}

function Badge({ estado }: { estado: string }) {
  return (
    <span className={`badge ${ESTADO_BADGE[estado] ?? 'bg-gray-100 text-gray-600'}`}>
      {estado}
    </span>
  )
}

// ─── Modal ────────────────────────────────────────────────────────────────────

function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg mx-4 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
          <h3 className="font-semibold text-slate-800">{title}</h3>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600 transition-colors">
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
        <div className="px-6 py-5">{children}</div>
      </div>
    </div>
  )
}

// ─── Movimiento Form ──────────────────────────────────────────────────────────

function MovimientoForm({ modo, item, esIngreso, onSave, onClose }: {
  modo: ModalMode; item?: Movimiento; esIngreso: boolean; onSave: () => void; onClose: () => void
}) {
  const hoy = format(new Date(), 'yyyy-MM-dd')
  const [form, setForm] = useState({
    tipo: item?.tipo ?? (esIngreso ? 'cobro' : 'pago'),
    descripcion: item?.descripcion ?? '',
    monto: item?.monto?.toString() ?? '',
    fecha: item?.fecha ? format(new Date(item.fecha), 'yyyy-MM-dd') : hoy,
    estado: item?.estado ?? 'pendiente',
    observaciones: item?.observaciones ?? '',
  })
  const [saving, setSaving] = useState(false)

  const tipoOpciones = esIngreso
    ? [{ v: 'cobro', l: 'Cobro a cliente' }, { v: 'otro', l: 'Otro ingreso' }]
    : [
      { v: 'pago', l: 'Pago general' },
      { v: 'proveedor', l: 'Pago a proveedor' },
      { v: 'impuesto', l: 'Impuesto / Vencimiento' },
      { v: 'sueldo', l: 'Sueldo / Cargas sociales' },
      { v: 'otro', l: 'Otro egreso' },
    ]

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setSaving(true)
    const payload = { ...form, monto: parseFloat(form.monto), es_ingreso: esIngreso }
    const url = item ? `/api/movimientos/${item.id}` : '/api/movimientos'
    const method = item ? 'PATCH' : 'POST'
    await fetch(url, { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) })
    setSaving(false)
    onSave()
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="label">Tipo</label>
          <select className="input" value={form.tipo} onChange={(e) => setForm({ ...form, tipo: e.target.value })}>
            {tipoOpciones.map((o) => <option key={o.v} value={o.v}>{o.l}</option>)}
          </select>
        </div>
        <div>
          <label className="label">Estado</label>
          <select className="input" value={form.estado} onChange={(e) => setForm({ ...form, estado: e.target.value })}>
            {['pendiente', 'confirmado', 'vencido', 'anulado'].map((s) => (
              <option key={s} value={s}>{s.charAt(0).toUpperCase() + s.slice(1)}</option>
            ))}
          </select>
        </div>
      </div>
      <div>
        <label className="label">Descripción</label>
        <input className="input" value={form.descripcion} onChange={(e) => setForm({ ...form, descripcion: e.target.value })} required />
      </div>
      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="label">Monto ($)</label>
          <MontoInput value={form.monto} onChange={(v) => setForm({ ...form, monto: v })} required />
        </div>
        <div>
          <label className="label">Fecha</label>
          <input type="date" className="input" value={form.fecha} onChange={(e) => setForm({ ...form, fecha: e.target.value })} required />
        </div>
      </div>
      <div>
        <label className="label">Observaciones</label>
        <textarea className="input resize-none" rows={2} value={form.observaciones} onChange={(e) => setForm({ ...form, observaciones: e.target.value })} />
      </div>
      <div className="flex gap-3 pt-2">
        <button type="button" onClick={onClose} className="btn-secondary flex-1">Cancelar</button>
        <button type="submit" disabled={saving} className="btn-primary flex-1 justify-center">
          {saving ? 'Guardando...' : modo === 'create' ? 'Crear' : 'Guardar'}
        </button>
      </div>
    </form>
  )
}

// ─── Cheque Form ──────────────────────────────────────────────────────────────

function ChequeForm({ modo, item, tipoDefault, onSave, onClose }: {
  modo: ModalMode; item?: Cheque; tipoDefault: 'emitido' | 'recibido'; onSave: () => void; onClose: () => void
}) {
  const hoy = format(new Date(), 'yyyy-MM-dd')
  const [form, setForm] = useState({
    tipo: item?.tipo ?? tipoDefault,
    numero: item?.numero ?? '',
    banco: item?.banco ?? '',
    monto: item?.monto?.toString() ?? '',
    fecha_emision: item?.fecha_emision ? format(new Date(item.fecha_emision), 'yyyy-MM-dd') : hoy,
    fecha_vto: item?.fecha_vto ? format(new Date(item.fecha_vto), 'yyyy-MM-dd') : hoy,
    contraparte: item?.contraparte ?? '',
    estado: item?.estado ?? 'pendiente',
    observaciones: item?.observaciones ?? '',
  })
  const [saving, setSaving] = useState(false)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setSaving(true)
    const url = item ? `/api/cheques/${item.id}` : '/api/cheques'
    const method = item ? 'PATCH' : 'POST'
    await fetch(url, { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...form, monto: parseFloat(form.monto) }) })
    setSaving(false)
    onSave()
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="label">Tipo</label>
          <select className="input" value={form.tipo} onChange={(e) => setForm({ ...form, tipo: e.target.value })}>
            <option value="recibido">Recibido (a cobrar)</option>
            <option value="emitido">Emitido (a pagar)</option>
          </select>
        </div>
        <div>
          <label className="label">Estado</label>
          <select className="input" value={form.estado} onChange={(e) => setForm({ ...form, estado: e.target.value })}>
            {['pendiente', 'depositado', 'acreditado', 'rechazado', 'anulado'].map((s) => (
              <option key={s} value={s}>{s.charAt(0).toUpperCase() + s.slice(1)}</option>
            ))}
          </select>
        </div>
      </div>
      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="label">Número de cheque</label>
          <input className="input font-mono" value={form.numero} onChange={(e) => setForm({ ...form, numero: e.target.value })} required />
        </div>
        <div>
          <label className="label">Banco</label>
          <input className="input" value={form.banco} onChange={(e) => setForm({ ...form, banco: e.target.value })} required />
        </div>
      </div>
      <div>
        <label className="label">{form.tipo === 'recibido' ? 'Emisor (cliente)' : 'Beneficiario (proveedor)'}</label>
        <input className="input" value={form.contraparte} onChange={(e) => setForm({ ...form, contraparte: e.target.value })} required />
      </div>
      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="label">Monto ($)</label>
          <MontoInput value={form.monto} onChange={(v) => setForm({ ...form, monto: v })} required />
        </div>
        <div>
          <label className="label">Vencimiento</label>
          <input type="date" className="input" value={form.fecha_vto} onChange={(e) => setForm({ ...form, fecha_vto: e.target.value })} required />
        </div>
      </div>
      <div>
        <label className="label">Fecha de emisión</label>
        <input type="date" className="input" value={form.fecha_emision} onChange={(e) => setForm({ ...form, fecha_emision: e.target.value })} required />
      </div>
      <div>
        <label className="label">Observaciones</label>
        <textarea className="input resize-none" rows={2} value={form.observaciones} onChange={(e) => setForm({ ...form, observaciones: e.target.value })} />
      </div>
      <div className="flex gap-3 pt-2">
        <button type="button" onClick={onClose} className="btn-secondary flex-1">Cancelar</button>
        <button type="submit" disabled={saving} className="btn-primary flex-1 justify-center">
          {saving ? 'Guardando...' : modo === 'create' ? 'Crear' : 'Guardar'}
        </button>
      </div>
    </form>
  )
}

// ─── Costo Form ───────────────────────────────────────────────────────────────

function CostoForm({ modo, item, tipoDefault, onSave, onClose }: {
  modo: ModalMode; item?: Costo; tipoDefault: 'fijo' | 'variable'; onSave: () => void; onClose: () => void
}) {
  const hoy = format(new Date(), 'yyyy-MM-dd')
  const [form, setForm] = useState({
    tipo: item?.tipo ?? tipoDefault,
    descripcion: item?.descripcion ?? '',
    categoria: item?.categoria ?? 'otro',
    monto: item?.monto?.toString() ?? '',
    frecuencia: item?.frecuencia ?? 'mensual',
    fecha: item?.fecha ? format(new Date(item.fecha), 'yyyy-MM-dd') : hoy,
    activo: item?.activo !== false,
  })
  const [saving, setSaving] = useState(false)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setSaving(true)
    const url = item ? `/api/costos/${item.id}` : '/api/costos'
    const method = item ? 'PATCH' : 'POST'
    await fetch(url, { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...form, monto: parseFloat(form.monto), frecuencia: form.tipo === 'fijo' ? form.frecuencia : null }) })
    setSaving(false)
    onSave()
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="label">Tipo</label>
          <select className="input" value={form.tipo} onChange={(e) => setForm({ ...form, tipo: e.target.value })}>
            <option value="fijo">Costo fijo</option>
            <option value="variable">Costo variable</option>
          </select>
        </div>
        <div>
          <label className="label">Categoría</label>
          <select className="input" value={form.categoria} onChange={(e) => setForm({ ...form, categoria: e.target.value })}>
            {[['alquiler', 'Alquiler'], ['servicios', 'Servicios'], ['sueldos', 'Sueldos'], ['impuestos', 'Impuestos'], ['marketing', 'Marketing'], ['mantenimiento', 'Mantenimiento'], ['otro', 'Otro']].map(([v, l]) => (
              <option key={v} value={v}>{l}</option>
            ))}
          </select>
        </div>
      </div>
      <div>
        <label className="label">Descripción</label>
        <input className="input" value={form.descripcion} onChange={(e) => setForm({ ...form, descripcion: e.target.value })} required />
      </div>
      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="label">Monto ($)</label>
          <MontoInput value={form.monto} onChange={(v) => setForm({ ...form, monto: v })} required />
        </div>
        {form.tipo === 'fijo' ? (
          <div>
            <label className="label">Frecuencia</label>
            <select className="input" value={form.frecuencia} onChange={(e) => setForm({ ...form, frecuencia: e.target.value })}>
              <option value="mensual">Mensual</option>
              <option value="semanal">Semanal</option>
              <option value="quincenal">Quincenal</option>
            </select>
          </div>
        ) : (
          <div>
            <label className="label">Fecha del gasto</label>
            <input type="date" className="input" value={form.fecha} onChange={(e) => setForm({ ...form, fecha: e.target.value })} required />
          </div>
        )}
      </div>
      {form.tipo === 'fijo' && (
        <div>
          <label className="label">Fecha de referencia (día del mes)</label>
          <input type="date" className="input" value={form.fecha} onChange={(e) => setForm({ ...form, fecha: e.target.value })} required />
          <p className="text-xs text-slate-400 mt-1">Se usará el día de esta fecha como día de pago mensual</p>
        </div>
      )}
      <div className="flex items-center gap-3">
        <input type="checkbox" id="activo" checked={form.activo} onChange={(e) => setForm({ ...form, activo: e.target.checked })} className="w-4 h-4 text-indigo-600 rounded" />
        <label htmlFor="activo" className="text-sm text-slate-700">Activo (se incluye en la proyección)</label>
      </div>
      <div className="flex gap-3 pt-2">
        <button type="button" onClick={onClose} className="btn-secondary flex-1">Cancelar</button>
        <button type="submit" disabled={saving} className="btn-primary flex-1 justify-center">
          {saving ? 'Guardando...' : modo === 'create' ? 'Crear' : 'Guardar'}
        </button>
      </div>
    </form>
  )
}

// ─── Delete confirm ───────────────────────────────────────────────────────────

function ConfirmDelete({ onConfirm, onClose }: { onConfirm: () => void; onClose: () => void }) {
  return (
    <Modal title="Confirmar eliminación" onClose={onClose}>
      <p className="text-slate-600 mb-6">¿Estás seguro de que querés eliminar este registro? Esta acción no se puede deshacer.</p>
      <div className="flex gap-3">
        <button onClick={onClose} className="btn-secondary flex-1 justify-center">Cancelar</button>
        <button onClick={onConfirm} className="btn-danger flex-1 justify-center">Eliminar</button>
      </div>
    </Modal>
  )
}

// ─── Main Component ───────────────────────────────────────────────────────────

export default function MovimientosClient() {
  const [tab, setTab] = useState<Tab>('cobros')
  const [cobros, setCobros] = useState<Movimiento[]>([])
  const [pagos, setPagos] = useState<Movimiento[]>([])
  const [cheques, setCheques] = useState<Cheque[]>([])
  const [costos, setCostos] = useState<Costo[]>([])
  const [loading, setLoading] = useState(true)
  const [modal, setModal] = useState<{ type: string; item?: any } | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<{ type: string; id: string } | null>(null)

  const fetchAll = useCallback(async () => {
    setLoading(true)
    const safeJson = async (r: Response) => {
      if (r.status === 401 || r.status === 404) { window.location.href = '/api/auth/signout'; return [] }
      const json = await r.json()
      return Array.isArray(json) ? json : []
    }
    const [c, p, ch, co] = await Promise.all([
      fetch('/api/movimientos?es_ingreso=true').then(safeJson),
      fetch('/api/movimientos?es_ingreso=false').then(safeJson),
      fetch('/api/cheques').then(safeJson),
      fetch('/api/costos').then(safeJson),
    ])
    setCobros(c)
    setPagos(p)
    setCheques(ch)
    setCostos(co)
    setLoading(false)
  }, [])

  useEffect(() => { fetchAll() }, [fetchAll])

  async function handleDelete() {
    if (!deleteTarget) return
    const url = deleteTarget.type === 'movimiento'
      ? `/api/movimientos/${deleteTarget.id}`
      : deleteTarget.type === 'cheque'
        ? `/api/cheques/${deleteTarget.id}`
        : `/api/costos/${deleteTarget.id}`
    await fetch(url, { method: 'DELETE' })
    setDeleteTarget(null)
    fetchAll()
  }

  const chequeRecibidos = cheques.filter((c) => c.tipo === 'recibido')
  const chequeEmitidos = cheques.filter((c) => c.tipo === 'emitido')
  const costosFijos = costos.filter((c) => c.tipo === 'fijo')
  const costosVariables = costos.filter((c) => c.tipo === 'variable')

  const tabs: Array<{ id: Tab; label: string; count: number }> = [
    { id: 'cobros', label: 'Cuentas x Cobrar', count: cobros.length },
    { id: 'pagos', label: 'Cuentas x Pagar', count: pagos.length },
    { id: 'cheques', label: 'Cheques', count: cheques.length },
    { id: 'costos', label: 'Costos', count: costos.length },
  ]

  return (
    <div className="p-8 max-w-7xl">
      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Movimientos</h1>
          <p className="text-slate-500 mt-1 text-sm">Gestión de cobros, pagos, cheques y costos</p>
        </div>
        <button
          onClick={() => setModal({ type: tab })}
          className="btn-primary"
        >
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
          </svg>
          Nuevo
        </button>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 mb-6 border-b border-slate-200">
        {tabs.map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={`px-4 py-3 text-sm font-medium transition-colors border-b-2 -mb-px ${tab === t.id
              ? 'border-indigo-600 text-indigo-600'
              : 'border-transparent text-slate-500 hover:text-slate-700'
              }`}
          >
            {t.label}
            {t.count > 0 && (
              <span className={`ml-2 px-1.5 py-0.5 rounded-full text-xs ${tab === t.id ? 'bg-indigo-100 text-indigo-700' : 'bg-slate-100 text-slate-500'}`}>
                {t.count}
              </span>
            )}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="flex justify-center py-16">
          <div className="w-8 h-8 border-2 border-indigo-600 border-t-transparent rounded-full animate-spin" />
        </div>
      ) : (
        <>
          {/* COBROS */}
          {tab === 'cobros' && (
            <MovimientoTable
              items={cobros}
              esIngreso={true}
              onEdit={(item) => setModal({ type: 'cobros', item })}
              onDelete={(id) => setDeleteTarget({ type: 'movimiento', id })}
            />
          )}

          {/* PAGOS */}
          {tab === 'pagos' && (
            <MovimientoTable
              items={pagos}
              esIngreso={false}
              onEdit={(item) => setModal({ type: 'pagos', item })}
              onDelete={(id) => setDeleteTarget({ type: 'movimiento', id })}
            />
          )}

          {/* CHEQUES */}
          {tab === 'cheques' && (
            <div className="space-y-8">
              <div>
                <div className="flex items-center justify-between mb-3">
                  <h2 className="font-semibold text-slate-700 flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-teal-500" />
                    Cheques recibidos ({chequeRecibidos.length})
                  </h2>
                  <button onClick={() => setModal({ type: 'cheques', item: undefined })} className="text-sm text-indigo-600 hover:underline">
                    + Agregar recibido
                  </button>
                </div>
                <ChequeTable items={chequeRecibidos} onEdit={(item) => setModal({ type: 'cheques', item })} onDelete={(id) => setDeleteTarget({ type: 'cheque', id })} />
              </div>
              <div>
                <div className="flex items-center justify-between mb-3">
                  <h2 className="font-semibold text-slate-700 flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-rose-500" />
                    Cheques emitidos ({chequeEmitidos.length})
                  </h2>
                  <button onClick={() => setModal({ type: 'cheques_emitidos' })} className="text-sm text-indigo-600 hover:underline">
                    + Agregar emitido
                  </button>
                </div>
                <ChequeTable items={chequeEmitidos} onEdit={(item) => setModal({ type: 'cheques', item })} onDelete={(id) => setDeleteTarget({ type: 'cheque', id })} />
              </div>
            </div>
          )}

          {/* COSTOS */}
          {tab === 'costos' && (
            <div className="space-y-8">
              <div>
                <div className="flex items-center justify-between mb-3">
                  <h2 className="font-semibold text-slate-700 flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-slate-500" />
                    Costos fijos ({costosFijos.length})
                  </h2>
                  <button onClick={() => setModal({ type: 'costos_fijos' })} className="text-sm text-indigo-600 hover:underline">
                    + Agregar costo fijo
                  </button>
                </div>
                <CostoTable items={costosFijos} onEdit={(item) => setModal({ type: 'costos', item })} onDelete={(id) => setDeleteTarget({ type: 'costo', id })} />
              </div>
              <div>
                <div className="flex items-center justify-between mb-3">
                  <h2 className="font-semibold text-slate-700 flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-amber-500" />
                    Costos variables ({costosVariables.length})
                  </h2>
                  <button onClick={() => setModal({ type: 'costos_variables' })} className="text-sm text-indigo-600 hover:underline">
                    + Agregar costo variable
                  </button>
                </div>
                <CostoTable items={costosVariables} onEdit={(item) => setModal({ type: 'costos', item })} onDelete={(id) => setDeleteTarget({ type: 'costo', id })} />
              </div>
            </div>
          )}
        </>
      )}

      {/* Modals */}
      {modal && (
        <Modal
          title={
            modal.item
              ? 'Editar registro'
              : modal.type === 'cobros' ? 'Nueva cuenta por cobrar'
                : modal.type === 'pagos' ? 'Nueva cuenta por pagar'
                  : modal.type === 'cheques' ? 'Nuevo cheque recibido'
                    : modal.type === 'cheques_emitidos' ? 'Nuevo cheque emitido'
                      : modal.type === 'costos_fijos' ? 'Nuevo costo fijo'
                        : 'Nuevo costo variable'
          }
          onClose={() => setModal(null)}
        >
          {(modal.type === 'cobros' || (modal.type === 'pagos') || (modal.item && 'es_ingreso' in modal.item)) && (
            <MovimientoForm
              modo={modal.item ? 'edit' : 'create'}
              item={modal.item}
              esIngreso={modal.type === 'cobros' || modal.item?.es_ingreso === true}
              onSave={() => { setModal(null); fetchAll() }}
              onClose={() => setModal(null)}
            />
          )}
          {(modal.type === 'cheques' || modal.type === 'cheques_emitidos' || (modal.item && 'numero' in modal.item)) && (
            <ChequeForm
              modo={modal.item ? 'edit' : 'create'}
              item={modal.item}
              tipoDefault={modal.type === 'cheques_emitidos' ? 'emitido' : 'recibido'}
              onSave={() => { setModal(null); fetchAll() }}
              onClose={() => setModal(null)}
            />
          )}
          {(modal.type === 'costos' || modal.type === 'costos_fijos' || modal.type === 'costos_variables' || (modal.item && 'categoria' in modal.item)) && (
            <CostoForm
              modo={modal.item ? 'edit' : 'create'}
              item={modal.item}
              tipoDefault={modal.type === 'costos_variables' ? 'variable' : 'fijo'}
              onSave={() => { setModal(null); fetchAll() }}
              onClose={() => setModal(null)}
            />
          )}
        </Modal>
      )}

      {deleteTarget && (
        <ConfirmDelete
          onConfirm={handleDelete}
          onClose={() => setDeleteTarget(null)}
        />
      )}
    </div>
  )
}

// ─── Sub-tables ───────────────────────────────────────────────────────────────

function MovimientoTable({ items, esIngreso, onEdit, onDelete }: {
  items: Movimiento[]; esIngreso: boolean; onEdit: (i: Movimiento) => void; onDelete: (id: string) => void
}) {
  const TIPO_LABELS: Record<string, string> = {
    cobro: 'Cobro', pago: 'Pago', impuesto: 'Impuesto', sueldo: 'Sueldo', proveedor: 'Proveedor', otro: 'Otro'
  }
  const total = items.reduce((s, i) => s + i.monto, 0)
  if (items.length === 0) return <EmptyState />
  return (
    <div className="card overflow-hidden">
      <table className="w-full text-sm">
        <thead>
          <tr className="bg-slate-50 border-b border-slate-100">
            <th className="text-left px-5 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wide">Descripción</th>
            <th className="text-left px-4 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wide">Tipo</th>
            <th className="text-left px-4 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wide">Fecha</th>
            <th className="text-left px-4 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wide">Estado</th>
            <th className="text-right px-5 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wide">Monto</th>
            <th className="px-4 py-3" />
          </tr>
        </thead>
        <tbody>
          {items.map((item) => (
            <tr key={item.id} className="border-b border-slate-50 hover:bg-slate-50 transition-colors">
              <td className="px-5 py-3">
                <p className="font-medium text-slate-800">{item.descripcion}</p>
                {item.observaciones && <p className="text-xs text-slate-400 mt-0.5 truncate max-w-xs">{item.observaciones}</p>}
              </td>
              <td className="px-4 py-3 text-slate-600">{TIPO_LABELS[item.tipo] ?? item.tipo}</td>
              <td className="px-4 py-3 text-slate-600">{formatDate(item.fecha)}</td>
              <td className="px-4 py-3"><Badge estado={item.estado} /></td>
              <td className={`px-5 py-3 text-right font-semibold ${esIngreso ? 'text-emerald-600' : 'text-red-600'}`}>
                {esIngreso ? '+' : '-'}{formatCurrency(item.monto)}
              </td>
              <td className="px-4 py-3">
                <div className="flex gap-2 justify-end">
                  <button onClick={() => onEdit(item)} className="text-slate-400 hover:text-indigo-600 transition-colors">
                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" /></svg>
                  </button>
                  <button onClick={() => onDelete(item.id)} className="text-slate-400 hover:text-red-500 transition-colors">
                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
                  </button>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr className="border-t border-slate-200 bg-slate-50">
            <td colSpan={4} className="px-5 py-3 text-sm font-semibold text-slate-600">Total</td>
            <td className={`px-5 py-3 text-right font-bold ${esIngreso ? 'text-emerald-700' : 'text-red-700'}`}>
              {esIngreso ? '+' : '-'}{formatCurrency(total)}
            </td>
            <td />
          </tr>
        </tfoot>
      </table>
    </div>
  )
}

function ChequeTable({ items, onEdit, onDelete }: { items: Cheque[]; onEdit: (i: Cheque) => void; onDelete: (id: string) => void }) {
  if (items.length === 0) return <EmptyState />
  return (
    <div className="card overflow-hidden">
      <table className="w-full text-sm">
        <thead>
          <tr className="bg-slate-50 border-b border-slate-100">
            <th className="text-left px-5 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wide">Nro / Banco</th>
            <th className="text-left px-4 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wide">Contraparte</th>
            <th className="text-left px-4 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wide">Vencimiento</th>
            <th className="text-left px-4 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wide">Estado</th>
            <th className="text-right px-5 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wide">Monto</th>
            <th className="px-4 py-3" />
          </tr>
        </thead>
        <tbody>
          {items.map((item) => (
            <tr key={item.id} className="border-b border-slate-50 hover:bg-slate-50 transition-colors">
              <td className="px-5 py-3">
                <p className="font-mono font-medium text-slate-800">{item.numero}</p>
                <p className="text-xs text-slate-400">{item.banco}</p>
              </td>
              <td className="px-4 py-3 text-slate-700">{item.contraparte}</td>
              <td className="px-4 py-3 text-slate-600">{formatDate(item.fecha_vto)}</td>
              <td className="px-4 py-3"><Badge estado={item.estado} /></td>
              <td className={`px-5 py-3 text-right font-semibold ${item.tipo === 'recibido' ? 'text-emerald-600' : 'text-red-600'}`}>
                {item.tipo === 'recibido' ? '+' : '-'}{formatCurrency(item.monto)}
              </td>
              <td className="px-4 py-3">
                <div className="flex gap-2 justify-end">
                  <button onClick={() => onEdit(item)} className="text-slate-400 hover:text-indigo-600 transition-colors">
                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" /></svg>
                  </button>
                  <button onClick={() => onDelete(item.id)} className="text-slate-400 hover:text-red-500 transition-colors">
                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
                  </button>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

function CostoTable({ items, onEdit, onDelete }: { items: Costo[]; onEdit: (i: Costo) => void; onDelete: (id: string) => void }) {
  const CATEG: Record<string, string> = { alquiler: 'Alquiler', servicios: 'Servicios', sueldos: 'Sueldos', impuestos: 'Impuestos', marketing: 'Marketing', mantenimiento: 'Mantenimiento', otro: 'Otro' }
  const FREQ: Record<string, string> = { mensual: 'Mensual', semanal: 'Semanal', quincenal: 'Quincenal', unico: 'Único' }
  if (items.length === 0) return <EmptyState />
  return (
    <div className="card overflow-hidden">
      <table className="w-full text-sm">
        <thead>
          <tr className="bg-slate-50 border-b border-slate-100">
            <th className="text-left px-5 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wide">Descripción</th>
            <th className="text-left px-4 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wide">Categoría</th>
            <th className="text-left px-4 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wide">Frecuencia / Fecha</th>
            <th className="text-left px-4 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wide">Activo</th>
            <th className="text-right px-5 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wide">Monto</th>
            <th className="px-4 py-3" />
          </tr>
        </thead>
        <tbody>
          {items.map((item) => (
            <tr key={item.id} className={`border-b border-slate-50 hover:bg-slate-50 transition-colors ${!item.activo ? 'opacity-50' : ''}`}>
              <td className="px-5 py-3 font-medium text-slate-800">{item.descripcion}</td>
              <td className="px-4 py-3 text-slate-600">{CATEG[item.categoria] ?? item.categoria}</td>
              <td className="px-4 py-3 text-slate-600">
                {item.tipo === 'fijo' && item.frecuencia
                  ? FREQ[item.frecuencia] ?? item.frecuencia
                  : formatDate(item.fecha)
                }
              </td>
              <td className="px-4 py-3">
                <span className={`badge ${item.activo ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-500'}`}>
                  {item.activo ? 'Activo' : 'Inactivo'}
                </span>
              </td>
              <td className="px-5 py-3 text-right font-semibold text-red-600">-{formatCurrency(item.monto)}</td>
              <td className="px-4 py-3">
                <div className="flex gap-2 justify-end">
                  <button onClick={() => onEdit(item)} className="text-slate-400 hover:text-indigo-600 transition-colors">
                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" /></svg>
                  </button>
                  <button onClick={() => onDelete(item.id)} className="text-slate-400 hover:text-red-500 transition-colors">
                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
                  </button>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

function EmptyState() {
  return (
    <div className="card p-12 text-center text-slate-400">
      <svg className="w-10 h-10 mx-auto mb-3 text-slate-300" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
      </svg>
      <p className="text-sm">Sin registros. Hacé clic en "Nuevo" para agregar.</p>
    </div>
  )
}
