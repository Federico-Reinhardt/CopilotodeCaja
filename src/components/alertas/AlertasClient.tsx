'use client'
import { useEffect, useState } from 'react'
import { formatDate } from '@/lib/utils'

interface Alerta {
  tipo: string
  severidad: 'alta' | 'media' | 'baja'
  mensaje: string
  fecha: string
}

const ICON_MAP: Record<string, JSX.Element> = {
  saldo_bajo: (
    <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
    </svg>
  ),
  saldo_negativo: (
    <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 17h8m0 0V9m0 8l-8-8-4 4-6-6" />
    </svg>
  ),
  cobertura_insuficiente_7: (
    <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z" />
    </svg>
  ),
  cobertura_insuficiente_15: (
    <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z" />
    </svg>
  ),
  cobertura_insuficiente_30: (
    <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
    </svg>
  ),
  concentracion_pagos: (
    <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
    </svg>
  ),
  obligaciones_proximas: (
    <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
    </svg>
  ),
}

const TIPO_LABELS: Record<string, string> = {
  saldo_bajo: 'Saldo crítico',
  saldo_negativo: 'Saldo negativo proyectado',
  cobertura_insuficiente_7: 'Cobertura insuficiente (7 días)',
  cobertura_insuficiente_15: 'Cobertura insuficiente (15 días)',
  cobertura_insuficiente_30: 'Cobertura insuficiente (30 días)',
  concentracion_pagos: 'Concentración de pagos',
  obligaciones_proximas: 'Obligaciones próximas',
}

const SEV_STYLES: Record<string, { card: string; badge: string; icon: string; label: string }> = {
  alta: {
    card: 'bg-red-50 border-red-200',
    badge: 'bg-red-100 text-red-700',
    icon: 'text-red-500',
    label: 'Alta prioridad',
  },
  media: {
    card: 'bg-amber-50 border-amber-200',
    badge: 'bg-amber-100 text-amber-700',
    icon: 'text-amber-500',
    label: 'Prioridad media',
  },
  baja: {
    card: 'bg-blue-50 border-blue-200',
    badge: 'bg-blue-100 text-blue-700',
    icon: 'text-blue-500',
    label: 'Informativa',
  },
}

export default function AlertasClient() {
  const [alertas, setAlertas] = useState<Alerta[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetch('/api/alertas')
      .then((r) => {
        if (r.status === 401 || r.status === 404) { window.location.href = '/api/auth/signout'; return null }
        return r.json()
      })
      .then((json) => { if (Array.isArray(json)) setAlertas(json) })
      .finally(() => setLoading(false))
  }, [])

  const altas = alertas.filter((a) => a.severidad === 'alta')
  const medias = alertas.filter((a) => a.severidad === 'media')
  const bajas = alertas.filter((a) => a.severidad === 'baja')

  return (
    <div className="p-8 max-w-4xl">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-slate-900">Alertas financieras</h1>
        <p className="text-slate-500 mt-1 text-sm">
          Generadas automáticamente en base a tu proyección de caja
        </p>
      </div>

      {loading ? (
        <div className="flex justify-center py-16">
          <div className="w-8 h-8 border-2 border-indigo-600 border-t-transparent rounded-full animate-spin" />
        </div>
      ) : alertas.length === 0 ? (
        <div className="card p-16 text-center">
          <div className="w-16 h-16 bg-emerald-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <svg className="w-8 h-8 text-emerald-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          </div>
          <p className="text-slate-600 font-medium text-lg">Todo en orden</p>
          <p className="text-slate-400 text-sm mt-1">No hay alertas activas en este momento</p>
        </div>
      ) : (
        <div className="space-y-8">
          {/* Resumen */}
          <div className="grid grid-cols-3 gap-4">
            <div className="card p-5 border-l-4 border-red-500">
              <p className="text-3xl font-bold text-red-600">{altas.length}</p>
              <p className="text-sm text-slate-500 mt-1">Alta prioridad</p>
            </div>
            <div className="card p-5 border-l-4 border-amber-500">
              <p className="text-3xl font-bold text-amber-600">{medias.length}</p>
              <p className="text-sm text-slate-500 mt-1">Prioridad media</p>
            </div>
            <div className="card p-5 border-l-4 border-blue-500">
              <p className="text-3xl font-bold text-blue-600">{bajas.length}</p>
              <p className="text-sm text-slate-500 mt-1">Informativas</p>
            </div>
          </div>

          {/* Lista de alertas */}
          <div className="space-y-3">
            {alertas.map((alerta, i) => {
              const s = SEV_STYLES[alerta.severidad]
              const icon = ICON_MAP[alerta.tipo]
              return (
                <div key={i} className={`rounded-xl border-2 p-5 ${s.card}`}>
                  <div className="flex items-start gap-4">
                    <div className={`flex-shrink-0 mt-0.5 ${s.icon}`}>{icon}</div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <p className="font-semibold text-slate-800 text-sm">
                          {TIPO_LABELS[alerta.tipo] ?? alerta.tipo}
                        </p>
                        <span className={`badge ${s.badge}`}>{s.label}</span>
                      </div>
                      <p className="text-slate-700 text-sm leading-relaxed">{alerta.mensaje}</p>
                      <p className="text-slate-400 text-xs mt-2">{formatDate(alerta.fecha)}</p>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>

          <p className="text-xs text-slate-400 text-center">
            Las alertas se recalculan automáticamente cada vez que actualizás tus movimientos
          </p>
        </div>
      )}
    </div>
  )
}
