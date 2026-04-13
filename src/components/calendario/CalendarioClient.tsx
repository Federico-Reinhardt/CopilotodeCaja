'use client'
import { useEffect, useState } from 'react'
import { formatCurrency, formatDate, TIPO_LABELS } from '@/lib/utils'

interface Evento {
  id: string
  fecha: string
  tipo: string
  descripcion: string
  monto: number
  esIngreso: boolean
  estado: string
  observaciones: string | null
  fuente: string
}

const TIPO_BADGE: Record<string, string> = {
  cobro: 'bg-emerald-100 text-emerald-700',
  pago: 'bg-red-100 text-red-700',
  impuesto: 'bg-orange-100 text-orange-700',
  sueldo: 'bg-blue-100 text-blue-700',
  proveedor: 'bg-purple-100 text-purple-700',
  cheque_recibido: 'bg-teal-100 text-teal-700',
  cheque_emitido: 'bg-rose-100 text-rose-700',
  costo_fijo: 'bg-slate-100 text-slate-700',
  costo_variable: 'bg-amber-100 text-amber-700',
  otro: 'bg-gray-100 text-gray-700',
}

const ESTADO_BADGE: Record<string, string> = {
  pendiente: 'bg-yellow-100 text-yellow-700',
  confirmado: 'bg-green-100 text-green-700',
  vencido: 'bg-red-100 text-red-700',
  acreditado: 'bg-green-100 text-green-700',
  depositado: 'bg-teal-100 text-teal-700',
  rechazado: 'bg-red-100 text-red-700',
  anulado: 'bg-gray-100 text-gray-500',
}

export default function CalendarioClient() {
  const [eventos, setEventos] = useState<Evento[]>([])
  const [loading, setLoading] = useState(true)
  const [filtroTipo, setFiltroTipo] = useState<'todos' | 'ingresos' | 'egresos'>('todos')
  const [filtroFuente, setFiltroFuente] = useState<string>('todos')

  useEffect(() => {
    fetch('/api/calendario')
      .then((r) => {
        if (r.status === 401 || r.status === 404) { window.location.href = '/api/auth/signout'; return null }
        return r.json()
      })
      .then((json) => { if (Array.isArray(json)) setEventos(json) })
      .finally(() => setLoading(false))
  }, [])

  const eventosFiltrados = eventos.filter((ev) => {
    if (filtroTipo === 'ingresos' && !ev.esIngreso) return false
    if (filtroTipo === 'egresos' && ev.esIngreso) return false
    if (filtroFuente !== 'todos' && ev.fuente !== filtroFuente) return false
    return true
  })

  // Agrupar por fecha
  const porFecha = eventosFiltrados.reduce((acc, ev) => {
    if (!acc[ev.fecha]) acc[ev.fecha] = []
    acc[ev.fecha].push(ev)
    return acc
  }, {} as Record<string, Evento[]>)

  const fechas = Object.keys(porFecha).sort()

  const totalIngresos = eventosFiltrados.filter((e) => e.esIngreso).reduce((s, e) => s + e.monto, 0)
  const totalEgresos = eventosFiltrados.filter((e) => !e.esIngreso).reduce((s, e) => s + e.monto, 0)

  return (
    <div className="p-8 max-w-5xl">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-slate-900">Calendario financiero</h1>
        <p className="text-slate-500 mt-1 text-sm">Todos los movimientos y vencimientos, ordenados por fecha</p>
      </div>

      {/* Filtros */}
      <div className="card p-4 mb-6 flex items-center gap-4 flex-wrap">
        <div className="flex gap-1">
          {[
            { value: 'todos', label: 'Todos' },
            { value: 'ingresos', label: 'Ingresos' },
            { value: 'egresos', label: 'Egresos' },
          ].map((f) => (
            <button
              key={f.value}
              onClick={() => setFiltroTipo(f.value as any)}
              className={`px-3 py-1.5 text-sm rounded-lg font-medium transition-colors ${filtroTipo === f.value
                ? 'bg-indigo-600 text-white'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
            >
              {f.label}
            </button>
          ))}
        </div>

        <div className="h-5 border-l border-slate-200" />

        <div className="flex gap-1 flex-wrap">
          {[
            { value: 'todos', label: 'Todo' },
            { value: 'movimiento', label: 'Movimientos' },
            { value: 'cheque', label: 'Cheques' },
            { value: 'costo', label: 'Costos' },
          ].map((f) => (
            <button
              key={f.value}
              onClick={() => setFiltroFuente(f.value)}
              className={`px-3 py-1.5 text-sm rounded-lg font-medium transition-colors ${filtroFuente === f.value
                ? 'bg-slate-700 text-white'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
            >
              {f.label}
            </button>
          ))}
        </div>

        <div className="ml-auto flex gap-6 text-sm">
          <span className="text-emerald-600 font-semibold">+{formatCurrency(totalIngresos)}</span>
          <span className="text-red-500 font-semibold">-{formatCurrency(totalEgresos)}</span>
        </div>
      </div>

      {loading ? (
        <div className="flex justify-center py-16">
          <div className="w-8 h-8 border-2 border-indigo-600 border-t-transparent rounded-full animate-spin" />
        </div>
      ) : fechas.length === 0 ? (
        <div className="card p-12 text-center text-slate-400">
          <p>No hay eventos para mostrar</p>
        </div>
      ) : (
        <div className="space-y-6">
          {fechas.map((fecha) => {
            const eventosDelDia = porFecha[fecha]
            const ingDia = eventosDelDia.filter((e) => e.esIngreso).reduce((s, e) => s + e.monto, 0)
            const egrDia = eventosDelDia.filter((e) => !e.esIngreso).reduce((s, e) => s + e.monto, 0)
            return (
              <div key={fecha}>
                {/* Fecha header */}
                <div className="flex items-center gap-4 mb-3">
                  <div className="bg-slate-800 text-white px-3 py-1 rounded-lg text-sm font-semibold">
                    {formatDate(fecha)}
                  </div>
                  <div className="flex-1 border-t border-slate-200" />
                  <div className="flex gap-3 text-sm">
                    {ingDia > 0 && <span className="text-emerald-600 font-medium">+{formatCurrency(ingDia)}</span>}
                    {egrDia > 0 && <span className="text-red-500 font-medium">-{formatCurrency(egrDia)}</span>}
                  </div>
                </div>

                {/* Eventos del día */}
                <div className="space-y-2">
                  {eventosDelDia.map((ev) => (
                    <div key={`${ev.id}-${ev.fecha}`} className="card px-5 py-4 flex items-center gap-4">
                      <div className={`w-3 h-3 rounded-full flex-shrink-0 ${ev.esIngreso ? 'bg-emerald-500' : 'bg-red-400'}`} />
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-slate-800 truncate">{ev.descripcion}</p>
                        <div className="flex items-center gap-2 mt-1">
                          <span className={`badge ${TIPO_BADGE[ev.tipo] ?? 'bg-gray-100 text-gray-600'}`}>
                            {TIPO_LABELS[ev.tipo] ?? ev.tipo}
                          </span>
                          <span className={`badge ${ESTADO_BADGE[ev.estado] ?? 'bg-gray-100 text-gray-600'}`}>
                            {ev.estado}
                          </span>
                          {ev.observaciones && (
                            <span className="text-xs text-slate-400 truncate max-w-xs">{ev.observaciones}</span>
                          )}
                        </div>
                      </div>
                      <span className={`text-base font-bold flex-shrink-0 ${ev.esIngreso ? 'text-emerald-600' : 'text-red-600'}`}>
                        {ev.esIngreso ? '+' : '-'}{formatCurrency(ev.monto)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
