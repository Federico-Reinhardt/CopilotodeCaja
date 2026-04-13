'use client'
import { useEffect, useState } from 'react'
import { formatCurrency, formatDate, formatDateShort, TIPO_LABELS } from '@/lib/utils'
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, ReferenceLine
} from 'recharts'
import Link from 'next/link'

interface DashboardData {
  empresa: { nombre: string; saldoActual: number }
  proyeccion: {
    saldoA7: number
    saldoA15: number
    saldoA30: number
    primerDiaNegativo: string | null
    faltanteTotal: number
    llegaA30Dias: boolean
    totalIngresos30: number
    totalEgresos30: number
    obligacionesProximas7: number
    obligacionesProximas15: number
    cobrosEsperados30: number
    dias: Array<{ fecha: string; saldo: number; ingresos: number; egresos: number }>
  }
  alertas: Array<{ tipo: string; severidad: string; mensaje: string; fecha: string }>
  proximosEventos: Array<{
    id: string
    tipo: string
    descripcion: string
    monto: number
    fecha: string
    esIngreso: boolean
    estado: string
  }>
}

const SeveridadBadge = ({ s }: { s: string }) => {
  const styles: Record<string, string> = {
    alta: 'bg-red-100 text-red-700',
    media: 'bg-amber-100 text-amber-700',
    baja: 'bg-blue-100 text-blue-700',
  }
  const labels: Record<string, string> = { alta: 'Alta', media: 'Media', baja: 'Baja' }
  return <span className={`badge ${styles[s] ?? 'bg-slate-100 text-slate-600'}`}>{labels[s] ?? s}</span>
}

const CustomTooltip = ({ active, payload, label }: any) => {
  if (!active || !payload?.length) return null
  const saldo = payload[0]?.value
  const [, mes, dia] = (label ?? '').split('-')
  return (
    <div className="bg-white border border-slate-200 rounded-lg p-3 shadow-lg text-sm">
      <p className="font-medium text-slate-700 mb-1">{dia}/{mes}</p>
      <p className={saldo >= 0 ? 'text-emerald-600 font-semibold' : 'text-red-600 font-semibold'}>
        {formatCurrency(saldo)}
      </p>
    </div>
  )
}

function SaldoCard({ label, value, sub }: { label: string; value: number; sub?: string }) {
  const pos = value >= 0
  return (
    <div className="card p-5">
      <p className="text-sm text-slate-500 mb-1">{label}</p>
      <p className={`text-2xl font-bold ${pos ? 'text-slate-800' : 'text-red-600'}`}>
        {formatCurrency(value)}
      </p>
      {sub && <p className="text-xs text-slate-400 mt-1">{sub}</p>}
    </div>
  )
}

export default function DashboardClient() {
  const [data, setData] = useState<DashboardData | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetch('/api/dashboard')
      .then((r) => {
        if (r.status === 401 || r.status === 404) {
          window.location.href = '/api/auth/signout'
          return null
        }
        return r.json()
      })
      .then((json) => { if (json) setData(json) })
      .finally(() => setLoading(false))
  }, [])

  if (loading) {
    return (
      <div className="p-8 flex items-center justify-center min-h-screen">
        <div className="text-center">
          <div className="w-8 h-8 border-2 border-indigo-600 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
          <p className="text-slate-500 text-sm">Calculando proyección...</p>
        </div>
      </div>
    )
  }

  if (!data || !data.proyeccion || !data.empresa) return null

  const { empresa, proyeccion, alertas, proximosEventos } = data
  const llegaA30 = proyeccion.llegaA30Dias
  const cobertura30 = proyeccion.totalEgresos30 > 0
    ? Math.min(100, Math.round((proyeccion.cobrosEsperados30 + empresa.saldoActual) / proyeccion.totalEgresos30 * 100))
    : 100

  // Chart data: muestra cada 3 días para no saturar
  const chartData = proyeccion.dias.map((d) => ({
    fecha: d.fecha,
    saldo: Math.round(d.saldo),
    label: formatDateShort(d.fecha),
  }))

  return (
    <div className="p-8 max-w-7xl">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-slate-900">Dashboard</h1>
        <p className="text-slate-500 mt-1 text-sm">{empresa.nombre}</p>
      </div>

      {/* Resumen ejecutivo */}
      <div className={`rounded-xl p-5 mb-6 border-2 ${llegaA30
        ? 'bg-emerald-50 border-emerald-200'
        : 'bg-red-50 border-red-200'
        }`}>
        <div className="flex items-center gap-3">
          <div className={`w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0 ${llegaA30 ? 'bg-emerald-500' : 'bg-red-500'}`}>
            {llegaA30
              ? <svg className="w-5 h-5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" /></svg>
              : <svg className="w-5 h-5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01M12 5a7 7 0 100 14A7 7 0 0012 5z" /></svg>
            }
          </div>
          <div>
            <p className={`font-semibold text-lg ${llegaA30 ? 'text-emerald-800' : 'text-red-800'}`}>
              {llegaA30
                ? 'Llegás a cubrir los próximos 30 días'
                : `No llegás: te faltan ${formatCurrency(proyeccion.faltanteTotal)}`
              }
            </p>
            {!llegaA30 && proyeccion.primerDiaNegativo && (
              <p className="text-red-600 text-sm mt-0.5">
                Primer día en rojo: {formatDate(proyeccion.primerDiaNegativo)}
              </p>
            )}
            {llegaA30 && (
              <p className="text-emerald-700 text-sm mt-0.5">
                Saldo estimado al día 30: {formatCurrency(proyeccion.saldoA30)}
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Cards de saldo */}
      <div className="grid grid-cols-4 gap-4 mb-6">
        <SaldoCard label="Saldo actual" value={empresa.saldoActual} sub="Hoy" />
        <SaldoCard label="Proyectado 7 días" value={proyeccion.saldoA7} />
        <SaldoCard label="Proyectado 15 días" value={proyeccion.saldoA15} />
        <SaldoCard label="Proyectado 30 días" value={proyeccion.saldoA30} />
      </div>

      {/* Chart + Alertas */}
      <div className="grid grid-cols-3 gap-6 mb-6">
        {/* Mini chart */}
        <div className="card p-5 col-span-2">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-semibold text-slate-800">Proyección de caja — 30 días</h2>
            <Link href="/proyeccion" className="text-indigo-600 text-sm hover:underline">Ver detalle →</Link>
          </div>
          <ResponsiveContainer width="100%" height={200}>
            <AreaChart data={chartData} margin={{ top: 5, right: 5, bottom: 0, left: 0 }}>
              <defs>
                <linearGradient id="saldoGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#10b981" stopOpacity={0.2} />
                  <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
              <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#94a3b8' }} tickLine={false} />
              <YAxis
                tick={{ fontSize: 11, fill: '#94a3b8' }}
                tickLine={false}
                tickFormatter={(v) => `$${(v / 1000000).toFixed(1)}M`}
              />
              <Tooltip content={<CustomTooltip />} />
              <ReferenceLine y={0} stroke="#ef4444" strokeDasharray="4 4" />
              <Area
                type="monotone"
                dataKey="saldo"
                stroke="#10b981"
                strokeWidth={2}
                fill="url(#saldoGrad)"
                dot={false}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        {/* Alertas */}
        <div className="card p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-semibold text-slate-800">Alertas</h2>
            <Link href="/alertas" className="text-indigo-600 text-sm hover:underline">Ver todas →</Link>
          </div>
          {alertas.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-32 text-slate-400">
              <svg className="w-8 h-8 mb-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              <p className="text-sm">Sin alertas activas</p>
            </div>
          ) : (
            <div className="space-y-3">
              {alertas.slice(0, 4).map((a, i) => (
                <div key={i} className={`p-3 rounded-lg border text-sm ${a.severidad === 'alta'
                  ? 'bg-red-50 border-red-200 text-red-800'
                  : a.severidad === 'media'
                    ? 'bg-amber-50 border-amber-200 text-amber-800'
                    : 'bg-blue-50 border-blue-200 text-blue-800'
                  }`}>
                  <div className="flex items-start gap-2">
                    <svg className="w-4 h-4 mt-0.5 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z" />
                    </svg>
                    <p className="leading-snug">{a.mensaje}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Indicadores + Próximos eventos */}
      <div className="grid grid-cols-3 gap-6">
        {/* Indicadores */}
        <div className="card p-5">
          <h2 className="font-semibold text-slate-800 mb-4">Indicadores clave</h2>
          <div className="space-y-4">
            <div className="flex justify-between items-center py-2 border-b border-slate-100">
              <span className="text-sm text-slate-600">Obligaciones próx. 7 días</span>
              <span className="font-semibold text-red-600 text-sm">{formatCurrency(proyeccion.obligacionesProximas7)}</span>
            </div>
            <div className="flex justify-between items-center py-2 border-b border-slate-100">
              <span className="text-sm text-slate-600">Obligaciones próx. 15 días</span>
              <span className="font-semibold text-red-600 text-sm">{formatCurrency(proyeccion.obligacionesProximas15)}</span>
            </div>
            <div className="flex justify-between items-center py-2 border-b border-slate-100">
              <span className="text-sm text-slate-600">Cobros esperados 30 días</span>
              <span className="font-semibold text-emerald-600 text-sm">{formatCurrency(proyeccion.cobrosEsperados30)}</span>
            </div>
            <div className="flex justify-between items-center py-2 border-b border-slate-100">
              <span className="text-sm text-slate-600">Total egresos 30 días</span>
              <span className="font-semibold text-slate-700 text-sm">{formatCurrency(proyeccion.totalEgresos30)}</span>
            </div>
            <div>
              <div className="flex justify-between items-center mb-1.5">
                <span className="text-sm text-slate-600">Cobertura 30 días</span>
                <span className={`font-bold text-sm ${cobertura30 >= 100 ? 'text-emerald-600' : cobertura30 >= 70 ? 'text-amber-600' : 'text-red-600'}`}>
                  {cobertura30}%
                </span>
              </div>
              <div className="w-full bg-slate-100 rounded-full h-2">
                <div
                  className={`h-2 rounded-full transition-all ${cobertura30 >= 100 ? 'bg-emerald-500' : cobertura30 >= 70 ? 'bg-amber-500' : 'bg-red-500'}`}
                  style={{ width: `${Math.min(100, cobertura30)}%` }}
                />
              </div>
            </div>
          </div>
        </div>

        {/* Próximos eventos */}
        <div className="card p-5 col-span-2">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-semibold text-slate-800">Próximos movimientos</h2>
            <Link href="/calendario" className="text-indigo-600 text-sm hover:underline">Ver calendario →</Link>
          </div>
          <div className="space-y-2">
            {proximosEventos.map((ev) => (
              <div key={ev.id} className="flex items-center gap-3 py-2.5 border-b border-slate-50 last:border-0">
                <div className={`w-2 h-2 rounded-full flex-shrink-0 ${ev.esIngreso ? 'bg-emerald-500' : 'bg-red-400'}`} />
                <div className="flex-1 min-w-0">
                  <p className="text-sm text-slate-700 truncate">{ev.descripcion}</p>
                  <p className="text-xs text-slate-400">{formatDate(ev.fecha)} · {TIPO_LABELS[ev.tipo] ?? ev.tipo}</p>
                </div>
                <span className={`text-sm font-semibold flex-shrink-0 ${ev.esIngreso ? 'text-emerald-600' : 'text-red-600'}`}>
                  {ev.esIngreso ? '+' : '-'}{formatCurrency(ev.monto)}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
