import {
  addDays,
  format,
  startOfDay,
  getDate,
  addMonths,
  setDate,
} from 'date-fns'

export interface EventoProyeccion {
  tipo: string
  descripcion: string
  monto: number
  esIngreso: boolean
}

export interface DiaProyeccion {
  fecha: string
  saldo: number
  ingresos: number
  egresos: number
  eventos: EventoProyeccion[]
}

export interface ResultadoProyeccion {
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
  obligacionesProximas15: number
  cobrosEsperados30: number
}

export interface AlertaGenerada {
  tipo: string
  severidad: 'alta' | 'media' | 'baja'
  mensaje: string
  fecha: string
}

export function calcularProyeccion(
  saldoInicial: number,
  movimientos: any[],
  cheques: any[],
  costItems: any[],
  dias = 30
): ResultadoProyeccion {
  const hoy = startOfDay(new Date())
  const fin = addDays(hoy, dias)

  // Mapa de flujos por día (keyed by 'yyyy-MM-dd')
  const flujoMap = new Map<
    string,
    { ingresos: number; egresos: number; eventos: EventoProyeccion[] }
  >()

  for (let i = 0; i <= dias; i++) {
    const key = format(addDays(hoy, i), 'yyyy-MM-dd')
    flujoMap.set(key, { ingresos: 0, egresos: 0, eventos: [] })
  }

  // Movimientos financieros
  for (const mov of movimientos) {
    if (mov.estado === 'anulado') continue
    const fecha = format(new Date(mov.fecha), 'yyyy-MM-dd')
    const dia = flujoMap.get(fecha)
    if (!dia) continue
    if (mov.es_ingreso) {
      dia.ingresos += mov.monto
      dia.eventos.push({
        tipo: mov.tipo,
        descripcion: mov.descripcion,
        monto: mov.monto,
        esIngreso: true,
      })
    } else {
      dia.egresos += mov.monto
      dia.eventos.push({
        tipo: mov.tipo,
        descripcion: mov.descripcion,
        monto: mov.monto,
        esIngreso: false,
      })
    }
  }

  // Cheques
  for (const cheque of cheques) {
    if (cheque.estado === 'rechazado' || cheque.estado === 'anulado') continue
    const fecha = format(new Date(cheque.fecha_vto), 'yyyy-MM-dd')
    const dia = flujoMap.get(fecha)
    if (!dia) continue
    if (cheque.tipo === 'recibido') {
      dia.ingresos += cheque.monto
      dia.eventos.push({
        tipo: 'cheque_recibido',
        descripcion: `Cheque #${cheque.numero} – ${cheque.contraparte}`,
        monto: cheque.monto,
        esIngreso: true,
      })
    } else {
      dia.egresos += cheque.monto
      dia.eventos.push({
        tipo: 'cheque_emitido',
        descripcion: `Cheque #${cheque.numero} – ${cheque.contraparte}`,
        monto: cheque.monto,
        esIngreso: false,
      })
    }
  }

  // Costos
  for (const costo of costItems) {
    if (!costo.activo) continue

    if (costo.tipo === 'variable' || !costo.frecuencia || costo.frecuencia === 'unico') {
      const fecha = format(new Date(costo.fecha), 'yyyy-MM-dd')
      const dia = flujoMap.get(fecha)
      if (dia) {
        dia.egresos += costo.monto
        dia.eventos.push({
          tipo: 'costo_variable',
          descripcion: costo.descripcion,
          monto: costo.monto,
          esIngreso: false,
        })
      }
    } else if (costo.frecuencia === 'mensual') {
      // Leer el día directamente del string ISO para evitar conversión de timezone
      const fechaISO = costo.fecha instanceof Date
        ? costo.fecha.toISOString().slice(0, 10)
        : String(costo.fecha).slice(0, 10)
      const diaDelMes = parseInt(fechaISO.split('-')[2], 10)
      // Cubrir todos los meses dentro de la ventana de proyección
      const mesesNecesarios = Math.ceil(dias / 28) + 2
      for (let mes = -1; mes <= mesesNecesarios; mes++) {
        try {
          const fechaOcurrencia = setDate(addMonths(hoy, mes), diaDelMes)
          const key = format(fechaOcurrencia, 'yyyy-MM-dd')
          const dia = flujoMap.get(key)
          if (dia) {
            dia.egresos += costo.monto
            dia.eventos.push({
              tipo: 'costo_fijo',
              descripcion: costo.descripcion,
              monto: costo.monto,
              esIngreso: false,
            })
          }
        } catch {
          // día inválido para ese mes (ej. día 31 en mes de 30 días)
        }
      }
    } else if (costo.frecuencia === 'semanal') {
      let fechaActual = new Date(costo.fecha)
      while (fechaActual <= fin) {
        const key = format(fechaActual, 'yyyy-MM-dd')
        const dia = flujoMap.get(key)
        if (dia) {
          dia.egresos += costo.monto
          dia.eventos.push({
            tipo: 'costo_fijo',
            descripcion: costo.descripcion,
            monto: costo.monto,
            esIngreso: false,
          })
        }
        fechaActual = addDays(fechaActual, 7)
      }
    }
  }

  // Calcular saldo acumulado
  let saldo = saldoInicial
  let primerDiaNegativo: string | null = null
  let faltanteTotal = 0
  let totalIngresos30 = 0
  let totalEgresos30 = 0
  const diasResultado: DiaProyeccion[] = []

  for (const [key, flujo] of flujoMap) {
    saldo += flujo.ingresos - flujo.egresos
    totalIngresos30 += flujo.ingresos
    totalEgresos30 += flujo.egresos

    if (saldo < 0 && !primerDiaNegativo) {
      primerDiaNegativo = key
    }
    if (saldo < 0) {
      faltanteTotal = Math.max(faltanteTotal, Math.abs(saldo))
    }

    diasResultado.push({
      fecha: key,
      saldo,
      ingresos: flujo.ingresos,
      egresos: flujo.egresos,
      eventos: flujo.eventos,
    })
  }

  const obligacionesProximas7 = diasResultado
    .slice(0, 7)
    .reduce((acc, d) => acc + d.egresos, 0)

  const obligacionesProximas15 = diasResultado
    .slice(0, 15)
    .reduce((acc, d) => acc + d.egresos, 0)

  const cobrosEsperados30 = totalIngresos30

  return {
    dias: diasResultado,
    saldoA7: diasResultado[7]?.saldo ?? saldo,
    saldoA15: diasResultado[15]?.saldo ?? saldo,
    saldoA30: diasResultado[30]?.saldo ?? saldo,
    primerDiaNegativo,
    faltanteTotal,
    llegaA30Dias: primerDiaNegativo === null,
    totalIngresos30,
    totalEgresos30,
    obligacionesProximas7,
    obligacionesProximas15,
    cobrosEsperados30,
  }
}

export function generarAlertas(
  saldoActual: number,
  resultado: ResultadoProyeccion
): AlertaGenerada[] {
  const alertas: AlertaGenerada[] = []
  const hoy = format(new Date(), 'yyyy-MM-dd')

  // Saldo actual bajo
  if (saldoActual < 500000) {
    alertas.push({
      tipo: 'saldo_bajo',
      severidad: 'alta',
      mensaje: `Saldo actual crítico: ${new Intl.NumberFormat('es-AR', { style: 'currency', currency: 'ARS', minimumFractionDigits: 0 }).format(saldoActual)}`,
      fecha: hoy,
    })
  }

  // Saldo negativo proyectado
  if (resultado.primerDiaNegativo) {
    const [año, mes, dia] = resultado.primerDiaNegativo.split('-')
    alertas.push({
      tipo: 'saldo_negativo',
      severidad: 'alta',
      mensaje: `Saldo proyectado negativo a partir del ${dia}/${mes}/${año}. Faltante estimado: ${new Intl.NumberFormat('es-AR', { style: 'currency', currency: 'ARS', minimumFractionDigits: 0 }).format(resultado.faltanteTotal)}`,
      fecha: resultado.primerDiaNegativo,
    })
  }

  // Cobertura insuficiente a 7 días
  if (resultado.saldoA7 < 0) {
    alertas.push({
      tipo: 'cobertura_insuficiente_7',
      severidad: 'alta',
      mensaje: `No cubrís los próximos 7 días. Saldo proyectado: ${new Intl.NumberFormat('es-AR', { style: 'currency', currency: 'ARS', minimumFractionDigits: 0 }).format(resultado.saldoA7)}`,
      fecha: hoy,
    })
  } else if (resultado.saldoA15 < 0) {
    alertas.push({
      tipo: 'cobertura_insuficiente_15',
      severidad: 'alta',
      mensaje: `No cubrís los próximos 15 días. Saldo proyectado: ${new Intl.NumberFormat('es-AR', { style: 'currency', currency: 'ARS', minimumFractionDigits: 0 }).format(resultado.saldoA15)}`,
      fecha: hoy,
    })
  } else if (resultado.saldoA30 < 0) {
    alertas.push({
      tipo: 'cobertura_insuficiente_30',
      severidad: 'media',
      mensaje: `No cubrís los próximos 30 días. Saldo proyectado: ${new Intl.NumberFormat('es-AR', { style: 'currency', currency: 'ARS', minimumFractionDigits: 0 }).format(resultado.saldoA30)}`,
      fecha: hoy,
    })
  }

  // Concentración de pagos en pocos días (>2 egresos en el mismo día)
  const diasConConcentracion = resultado.dias.filter(
    (d) => d.eventos.filter((e) => !e.esIngreso).length >= 3
  )
  for (const dia of diasConConcentracion.slice(0, 2)) {
    const [año, mes, diaNum] = dia.fecha.split('-')
    alertas.push({
      tipo: 'concentracion_pagos',
      severidad: 'media',
      mensaje: `Alta concentración de pagos el ${diaNum}/${mes}: ${new Intl.NumberFormat('es-AR', { style: 'currency', currency: 'ARS', minimumFractionDigits: 0 }).format(dia.egresos)} en egresos`,
      fecha: dia.fecha,
    })
  }

  // Obligaciones próximas grandes (> 1M en próximos 7 días)
  if (resultado.obligacionesProximas7 > 1000000) {
    alertas.push({
      tipo: 'obligaciones_proximas',
      severidad: 'media',
      mensaje: `Próximos 7 días: ${new Intl.NumberFormat('es-AR', { style: 'currency', currency: 'ARS', minimumFractionDigits: 0 }).format(resultado.obligacionesProximas7)} en compromisos de pago`,
      fecha: hoy,
    })
  }

  return alertas
}
