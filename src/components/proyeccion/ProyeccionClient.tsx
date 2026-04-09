'use client'
import { useEffect, useState } from 'react'
import { formatCurrency, formatDate, formatDateShort } from '@/lib/utils'
import {
  ComposedChart, Bar, Line, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, ReferenceLine, Legend
} from 'recharts'

interface DiaProyeccion {
  fecha: string
  saldo: number
  ingresos: number
  egresos: number
  eventos: Array<{ tipo: string; descripcion: string; monto: number; esIngreso: boolean }>
}

interface ProyeccionData {
  dias: DiaProyeccion[]
  saldoA7: number
  saldoA15: number
  saldoA30: number
  primerDiaNegativo: string | null
  faltanteTotal: number
  llegaA30Dias: boolean
  totalIngresos30: number
  totalEgresos30: number
  obligacionesProximas7: number
}

const CustomTooltip = ({ active, payload, label }: any) => {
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

export default function ProyeccionClient() {
  const [data, setData] = useState<ProyeccionData | null>(null)
  const [diaSeleccionado, setDiaSeleccionado] = useState<DiaProyeccion | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetch('/api/proyeccion')
      .then((r) => r.json())
      .then(setData)
      .finally(() => setLoading(false))
  }, [])

  if (loading) {
    return (
      <div className="p-8 flex items-center justify-center min-h-screen">
        <div className="w-8 h-8 border-2 border-indigo-600 border-t-transparent rounded-full animate-spin" />
      </div>
    )
  }

  if (!data) return null

  const chartData = data.dias.map((d) => ({
    ...d,
    label: formatDateShort(d.fecha),
    saldo: Math.round(d.saldo),
  }))

  return (
    <div className="p-8 max-w-7xl">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-slate-900">Proyección de caja</h1>
        <p className="text-slate-500 mt-1 text-sm">Flujo de caja proyectado a 30 días</p>
      </div>

      {/* Resumen ejecutivo */}
      <div className={`rounded-xl p-5 mb-6 border-2 ${data.llegaA30Dias ? 'bg-emerald-50 border-emerald-200' : 'bg-red-50 border-red-200'}`}>
        <div className="flex items-center gap-4">
          <div className={`w-12 h-12 rounded-full flex items-center justify-center ${data.llegaA30Dias ? 'bg-emerald-500' : 'bg-red-500'}`}>
            {data.llegaA30Dias
              ? <svg className="w-6 h-6 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" /></svg>
              : <svg className="w-6 h-6 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
            }
          </div>
          <div>
            <p className={`font-bold text-xl ${data.llegaA30Dias ? 'text-emerald-800' : 'text-red-800'}`}>
              {data.llegaA30Dias
                ? 'Llegás a cubrir los próximos 30 días'
                : `No llegás: te faltan ${formatCurrency(data.faltanteTotal)}`
              }
            </p>
            {!data.llegaA30Dias && data.primerDiaNegativo && (
              <p className="text-red-600 text-sm">Primer día negativo: {formatDate(data.primerDiaNegativo)}</p>
            )}
          </div>
        </div>
      </div>

      {/* Cards */}
      <div className="grid grid-cols-4 gap-4 mb-6">
        {[
          { label: 'Saldo proyectado 7 días', value: data.saldoA7 },
          { label: 'Saldo proyectado 15 días', value: data.saldoA15 },
          { label: 'Saldo proyectado 30 días', value: data.saldoA30 },
          { label: 'Faltante total estimado', value: -data.faltanteTotal, danger: true },
        ].map((c) => (
          <div key={c.label} className="card p-5">
            <p className="text-xs text-slate-500 mb-1">{c.label}</p>
            <p className={`text-xl font-bold ${c.danger || c.value < 0 ? 'text-red-600' : 'text-emerald-700'}`}>
              {c.danger && data.faltanteTotal === 0 ? '—' : formatCurrency(c.value)}
            </p>
          </div>
        ))}
      </div>

      {/* Chart */}
      <div className="card p-6 mb-6">
        <h2 className="font-semibold text-slate-800 mb-4">Saldo diario proyectado</h2>
        <ResponsiveContainer width="100%" height={320}>
          <ComposedChart data={chartData} margin={{ top: 5, right: 10, bottom: 5, left: 10 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
            <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#94a3b8' }} tickLine={false} />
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
            <Tooltip content={<CustomTooltip />} />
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
              activeDot={{ r: 5, onClick: (_, payload) => setDiaSeleccionado((payload as any).payload) }}
            />
          </ComposedChart>
        </ResponsiveContainer>
        <p className="text-xs text-slate-400 mt-2 text-center">Hacé clic en la línea de saldo para ver el detalle de ese día</p>
      </div>

      {/* Tabla de días */}
      <div className="card overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
          <h2 className="font-semibold text-slate-800">Detalle día a día</h2>
          {diaSeleccionado && (
            <button onClick={() => setDiaSeleccionado(null)} className="text-xs text-slate-400 hover:text-slate-600">
              Limpiar selección ×
            </button>
          )}
        </div>

        {diaSeleccionado ? (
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
                  <th className="text-left px-6 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wide">Fecha</th>
                  <th className="text-right px-4 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wide">Ingresos</th>
                  <th className="text-right px-4 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wide">Egresos</th>
                  <th className="text-right px-6 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wide">Saldo proyectado</th>
                </tr>
              </thead>
              <tbody>
                {data.dias.map((dia) => (
                  <tr
                    key={dia.fecha}
                    className={`border-b border-slate-50 hover:bg-slate-50 cursor-pointer transition-colors ${dia.saldo < 0 ? 'bg-red-50' : ''}`}
                    onClick={() => setDiaSeleccionado(dia)}
                  >
                    <td className="px-6 py-3 font-medium text-slate-700">{formatDate(dia.fecha)}</td>
                    <td className="px-4 py-3 text-right text-emerald-600">
                      {dia.ingresos > 0 ? `+${formatCurrency(dia.ingresos)}` : '—'}
                    </td>
                    <td className="px-4 py-3 text-right text-red-500">
                      {dia.egresos > 0 ? `-${formatCurrency(dia.egresos)}` : '—'}
                    </td>
                    <td className={`px-6 py-3 text-right font-semibold ${dia.saldo < 0 ? 'text-red-600' : 'text-slate-800'}`}>
                      {formatCurrency(dia.saldo)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}
