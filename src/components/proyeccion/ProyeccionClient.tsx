'use client'
import { useEffect, useState, useCallback } from 'react'
import { formatCurrency, formatDate, formatDateShort } from '@/lib/utils'
import {
  ComposedChart, Bar, Line, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, ReferenceLine, Legend
} from 'recharts'

type Periodo = 30 | 180 | 365

interface DiaProyeccion {
  fecha: string
  saldo: number
  ingresos: number
  egresos: number
  eventos: Array<{ tipo: string; descripcion: string; monto: number; esIngreso: boolean }>
}

interface ProyeccionData {
  dias: DiaProyeccion[]
  primerDiaNegativo: string | null
  faltanteTotal: number
  llegaA30Dias: boolean
}

// Agrega días en semanas (para 6 meses)
function agruparPorSemana(dias: DiaProyeccion[]) {
  const semanas: { label: string; saldo: number; ingresos: number; egresos: number }[] = []
  for (let i = 0; i < dias.length; i += 7) {
    const bloque = dias.slice(i, i + 7)
    semanas.push({
      label: formatDateShort(bloque[0].fecha),
      saldo: Math.round(bloque[bloque.length - 1].saldo),
      ingresos: bloque.reduce((s, d) => s + d.ingresos, 0),
      egresos: bloque.reduce((s, d) => s + d.egresos, 0),
    })
  }
  return semanas
}

// Agrega días en meses (para 12 meses)
function agruparPorMes(dias: DiaProyeccion[]) {
  const meses = new Map<string, DiaProyeccion[]>()
  for (const d of dias) {
    const key = d.fecha.slice(0, 7)
    if (!meses.has(key)) meses.set(key, [])
    meses.get(key)!.push(d)
  }
  return Array.from(meses.entries()).map(([key, bloque]) => {
    const [año, mes] = key.split('-')
    const nombresMes = ['Ene','Feb','Mar','Abr','May','Jun','Jul','Ago','Sep','Oct','Nov','Dic']
    return {
      label: `${nombresMes[parseInt(mes) - 1]} ${año.slice(2)}`,
      saldo: Math.round(bloque[bloque.length - 1].saldo),
      ingresos: bloque.reduce((s, d) => s + d.ingresos, 0),
      egresos: bloque.reduce((s, d) => s + d.egresos, 0),
    }
  })
}

const CustomTooltip = ({ active, payload, label, periodo }: any) => {
  if (!active || !payload?.length) return null
  const data = payload[0]?.payload
  return (
    <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-xl text-sm min-w-52">
      <p className="font-semibold text-slate-800 mb-2">{label}</p>
      {data?.ingresos > 0 && (
        <p className="text-emerald-600">Ingresos: <span className="font-bold">{formatCurrency(data.ingresos)}</span></p>
      )}
      {data?.egresos > 0 && (
        <p className="text-red-500">Egresos: <span className="font-bold">{formatCurrency(data.egresos)}</span></p>
      )}
      <p className={`font-bold mt-1 pt-1 border-t border-slate-100 ${data?.saldo >= 0 ? 'text-emerald-700' : 'text-red-600'}`}>
        Saldo: {formatCurrency(data?.saldo ?? 0)}
      </p>
    </div>
  )
}

const PERIODOS: { value: Periodo; label: string }[] = [
  { value: 30, label: '30 días' },
  { value: 180, label: '6 meses' },
  { value: 365, label: '12 meses' },
]

export default function ProyeccionClient() {
  const [data, setData] = useState<ProyeccionData | null>(null)
  const [periodo, setPeriodo] = useState<Periodo>(30)
  const [diaSeleccionado, setDiaSeleccionado] = useState<DiaProyeccion | null>(null)
  const [loading, setLoading] = useState(true)

  const fetchData = useCallback((p: Periodo) => {
    setLoading(true)
    setDiaSeleccionado(null)
    fetch(`/api/proyeccion?dias=${p}`)
      .then((r) => {
        if (r.status === 401 || r.status === 404) { window.location.href = '/api/auth/signout'; return null }
        return r.json()
      })
      .then((json) => { if (json) setData(json) })
      .finally(() => setLoading(false))
  }, [])

  useEffect(() => { fetchData(30) }, [fetchData])

  const handlePeriodo = (p: Periodo) => {
    setPeriodo(p)
    fetchData(p)
  }

  // Derivar datos del chart segun periodo
  const chartData = !data ? [] : periodo === 30
    ? data.dias.map((d) => ({ label: formatDateShort(d.fecha), saldo: Math.round(d.saldo), ingresos: d.ingresos, egresos: d.egresos }))
    : periodo === 180
    ? agruparPorSemana(data.dias)
    : agruparPorMes(data.dias)

  // Cards segun periodo
  const cards = !data ? [] : periodo === 30
    ? [
        { label: 'Saldo 7 días', value: data.dias[7]?.saldo ?? 0 },
        { label: 'Saldo 15 días', value: data.dias[15]?.saldo ?? 0 },
        { label: 'Saldo 30 días', value: data.dias[30]?.saldo ?? 0 },
        { label: 'Faltante estimado', value: -data.faltanteTotal, esFaltante: true },
      ]
    : periodo === 180
    ? [
        { label: 'Saldo 1 mes', value: data.dias[29]?.saldo ?? 0 },
        { label: 'Saldo 3 meses', value: data.dias[89]?.saldo ?? 0 },
        { label: 'Saldo 6 meses', value: data.dias[179]?.saldo ?? 0 },
        { label: 'Faltante estimado', value: -data.faltanteTotal, esFaltante: true },
      ]
    : [
        { label: 'Saldo 3 meses', value: data.dias[89]?.saldo ?? 0 },
        { label: 'Saldo 6 meses', value: data.dias[179]?.saldo ?? 0 },
        { label: 'Saldo 9 meses', value: data.dias[269]?.saldo ?? 0 },
        { label: 'Saldo 12 meses', value: data.dias[364]?.saldo ?? 0 },
      ]

  const llegaAlPeriodo = data ? data.primerDiaNegativo === null : true
  const periodoLabel = periodo === 30 ? '30 días' : periodo === 180 ? '6 meses' : '12 meses'

  // Tabla: para 30d muestra días, para 180d/365d muestra el mismo granulado que el chart
  const tablaData = !data ? [] : periodo === 30
    ? data.dias
    : periodo === 180
    ? agruparPorSemana(data.dias).map((s) => ({ fecha: s.label, saldo: s.saldo, ingresos: s.ingresos, egresos: s.egresos, eventos: [] }))
    : agruparPorMes(data.dias).map((m) => ({ fecha: m.label, saldo: m.saldo, ingresos: m.ingresos, egresos: m.egresos, eventos: [] }))

  return (
    <div className="p-8 max-w-7xl">
      {/* Header con selector de periodo */}
      <div className="mb-8 flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Proyección de caja</h1>
          <p className="text-slate-500 mt-1 text-sm">Flujo de caja proyectado a {periodoLabel}</p>
        </div>
        <div className="flex gap-1 bg-slate-100 rounded-lg p-1">
          {PERIODOS.map((p) => (
            <button
              key={p.value}
              onClick={() => handlePeriodo(p.value)}
              className={`px-4 py-2 rounded-md text-sm font-medium transition-all ${
                periodo === p.value
                  ? 'bg-white text-indigo-700 shadow-sm'
                  : 'text-slate-500 hover:text-slate-700'
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="flex items-center justify-center h-64">
          <div className="w-8 h-8 border-2 border-indigo-600 border-t-transparent rounded-full animate-spin" />
        </div>
      ) : !data ? null : (
        <>
          {/* Resumen ejecutivo */}
          <div className={`rounded-xl p-5 mb-6 border-2 ${llegaAlPeriodo ? 'bg-emerald-50 border-emerald-200' : 'bg-red-50 border-red-200'}`}>
            <div className="flex items-center gap-4">
              <div className={`w-12 h-12 rounded-full flex items-center justify-center ${llegaAlPeriodo ? 'bg-emerald-500' : 'bg-red-500'}`}>
                {llegaAlPeriodo
                  ? <svg className="w-6 h-6 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" /></svg>
                  : <svg className="w-6 h-6 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
                }
              </div>
              <div>
                <p className={`font-bold text-xl ${llegaAlPeriodo ? 'text-emerald-800' : 'text-red-800'}`}>
                  {llegaAlPeriodo
                    ? `Llegás a cubrir los próximos ${periodoLabel}`
                    : `No llegás: te faltan ${formatCurrency(data.faltanteTotal)}`
                  }
                </p>
                {!llegaAlPeriodo && data.primerDiaNegativo && (
                  <p className="text-red-600 text-sm">Primer día negativo: {formatDate(data.primerDiaNegativo)}</p>
                )}
              </div>
            </div>
          </div>

          {/* Cards */}
          <div className="grid grid-cols-4 gap-4 mb-6">
            {cards.map((c) => (
              <div key={c.label} className="card p-5">
                <p className="text-xs text-slate-500 mb-1">{c.label}</p>
                <p className={`text-xl font-bold ${'esFaltante' in c && c.esFaltante && data.faltanteTotal === 0 ? 'text-slate-400' : c.value < 0 ? 'text-red-600' : 'text-emerald-700'}`}>
                  {'esFaltante' in c && c.esFaltante && data.faltanteTotal === 0 ? '—' : formatCurrency(c.value)}
                </p>
              </div>
            ))}
          </div>

          {/* Chart */}
          <div className="card p-6 mb-6">
            <h2 className="font-semibold text-slate-800 mb-4">
              Saldo proyectado — {periodoLabel}
              {periodo > 30 && <span className="text-xs text-slate-400 font-normal ml-2">{periodo === 180 ? '(agrupado por semana)' : '(agrupado por mes)'}</span>}
            </h2>
            <ResponsiveContainer width="100%" height={320}>
              <ComposedChart data={chartData} margin={{ top: 5, right: 10, bottom: 5, left: 10 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis
                  dataKey="label"
                  tick={{ fontSize: periodo === 30 ? 11 : 10, fill: '#94a3b8' }}
                  tickLine={false}
                  interval={periodo === 30 ? 4 : 0}
                />
                <YAxis
                  yAxisId="left"
                  tick={{ fontSize: 11, fill: '#94a3b8' }}
                  tickLine={false}
                  tickFormatter={(v) => `$${(v / 1000000).toFixed(1)}M`}
                />
                <YAxis
                  yAxisId="right"
                  orientation="right"
                  tick={{ fontSize: 11, fill: '#94a3b8' }}
                  tickLine={false}
                  tickFormatter={(v) => `$${(v / 1000000).toFixed(1)}M`}
                />
                <Tooltip content={<CustomTooltip periodo={periodo} />} />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <ReferenceLine yAxisId="left" y={0} stroke="#ef4444" strokeDasharray="4 4" label={{ value: '$0', fill: '#ef4444', fontSize: 11 }} />
                <Bar yAxisId="right" dataKey="ingresos" name="Ingresos" fill="#10b98133" stroke="#10b981" stackId="a" />
                <Bar yAxisId="right" dataKey="egresos" name="Egresos" fill="#ef444433" stroke="#ef4444" stackId="b" />
                <Line
                  yAxisId="left"
                  type="monotone"
                  dataKey="saldo"
                  name="Saldo"
                  stroke="#4f46e5"
                  strokeWidth={2.5}
                  dot={false}
                  activeDot={periodo === 30 ? { r: 5, onClick: (_: any, payload: any) => setDiaSeleccionado(data.dias.find(d => formatDateShort(d.fecha) === payload.payload.label) ?? null) } : { r: 4 }}
                />
              </ComposedChart>
            </ResponsiveContainer>
            {periodo === 30 && <p className="text-xs text-slate-400 mt-2 text-center">Hacé clic en la línea de saldo para ver el detalle de ese día</p>}
          </div>

          {/* Tabla */}
          <div className="card overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
              <h2 className="font-semibold text-slate-800">
                {periodo === 30 ? 'Detalle día a día' : periodo === 180 ? 'Detalle semanal' : 'Detalle mensual'}
              </h2>
              {diaSeleccionado && (
                <button onClick={() => setDiaSeleccionado(null)} className="text-xs text-slate-400 hover:text-slate-600">
                  Limpiar selección ×
                </button>
              )}
            </div>

            {periodo === 30 && diaSeleccionado ? (
              <div className="p-6">
                <div className="flex items-center gap-4 mb-4">
                  <h3 className="font-semibold text-slate-800">{formatDate(diaSeleccionado.fecha)}</h3>
                  <span className={`font-bold text-lg ${diaSeleccionado.saldo >= 0 ? 'text-emerald-600' : 'text-red-600'}`}>
                    Saldo: {formatCurrency(diaSeleccionado.saldo)}
                  </span>
                </div>
                {diaSeleccionado.eventos.length === 0 ? (
                  <p className="text-slate-400 text-sm">Sin movimientos este día</p>
                ) : (
                  <div className="space-y-2">
                    {diaSeleccionado.eventos.map((ev, i) => (
                      <div key={i} className="flex items-center gap-3 py-2 border-b border-slate-50">
                        <div className={`w-2 h-2 rounded-full ${ev.esIngreso ? 'bg-emerald-500' : 'bg-red-400'}`} />
                        <p className="text-sm text-slate-700 flex-1">{ev.descripcion}</p>
                        <span className={`font-semibold text-sm ${ev.esIngreso ? 'text-emerald-600' : 'text-red-600'}`}>
                          {ev.esIngreso ? '+' : '-'}{formatCurrency(ev.monto)}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-100">
                      <th className="text-left px-6 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wide">
                        {periodo === 30 ? 'Fecha' : periodo === 180 ? 'Semana' : 'Mes'}
                      </th>
                      <th className="text-right px-4 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wide">Ingresos</th>
                      <th className="text-right px-4 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wide">Egresos</th>
                      <th className="text-right px-6 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wide">Saldo proyectado</th>
                    </tr>
                  </thead>
                  <tbody>
                    {tablaData.map((fila, idx) => (
                      <tr
                        key={idx}
                        className={`border-b border-slate-50 transition-colors ${fila.saldo < 0 ? 'bg-red-50' : ''} ${periodo === 30 ? 'hover:bg-slate-50 cursor-pointer' : ''}`}
                        onClick={() => periodo === 30 && 'eventos' in fila && setDiaSeleccionado(data.dias[idx])}
                      >
                        <td className="px-6 py-3 font-medium text-slate-700">
                          {periodo === 30 ? formatDate((fila as DiaProyeccion).fecha) : fila.fecha}
                        </td>
                        <td className="px-4 py-3 text-right text-emerald-600">
                          {fila.ingresos > 0 ? `+${formatCurrency(fila.ingresos)}` : '—'}
                        </td>
                        <td className="px-4 py-3 text-right text-red-500">
                          {fila.egresos > 0 ? `-${formatCurrency(fila.egresos)}` : '—'}
                        </td>
                        <td className={`px-6 py-3 text-right font-semibold ${fila.saldo < 0 ? 'text-red-600' : 'text-slate-800'}`}>
                          {formatCurrency(fila.saldo)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  )
}
