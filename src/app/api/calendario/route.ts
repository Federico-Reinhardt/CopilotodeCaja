import { NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { db } from '@/lib/db'
import { format, addDays, startOfDay } from 'date-fns'
import { getDate, addMonths, setDate } from 'date-fns'

export async function GET() {
  const session = await getServerSession(authOptions)
  if (!session) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
  const empresaId = (session.user as any).empresaId

  const hoy = startOfDay(new Date())
  const fin = addDays(hoy, 60)

  const [movimientos, cheques, costos] = await Promise.all([
    db.financialMovement.findMany({
      where: { empresaId, estado: { not: 'anulado' } },
      orderBy: { fecha: 'asc' },
    }),
    db.check.findMany({
      where: { empresaId, estado: { notIn: ['rechazado', 'anulado'] } },
      orderBy: { fecha_vto: 'asc' },
    }),
    db.costItem.findMany({ where: { empresaId, activo: true } }),
  ])

  const eventos: any[] = []

  for (const mov of movimientos) {
    eventos.push({
      id: mov.id,
      fecha: format(new Date(mov.fecha), 'yyyy-MM-dd'),
      tipo: mov.tipo,
      descripcion: mov.descripcion,
      monto: mov.monto,
      esIngreso: mov.es_ingreso,
      estado: mov.estado,
      observaciones: mov.observaciones,
      fuente: 'movimiento',
    })
  }

  for (const cheque of cheques) {
    eventos.push({
      id: cheque.id,
      fecha: format(new Date(cheque.fecha_vto), 'yyyy-MM-dd'),
      tipo: cheque.tipo === 'recibido' ? 'cheque_recibido' : 'cheque_emitido',
      descripcion: `Cheque #${cheque.numero} – ${cheque.contraparte} (${cheque.banco})`,
      monto: cheque.monto,
      esIngreso: cheque.tipo === 'recibido',
      estado: cheque.estado,
      observaciones: cheque.observaciones,
      fuente: 'cheque',
    })
  }

  for (const costo of costos) {
    if (costo.tipo === 'variable' || !costo.frecuencia || costo.frecuencia === 'unico') {
      const fecha = new Date(costo.fecha)
      if (fecha >= hoy && fecha <= fin) {
        eventos.push({
          id: costo.id,
          fecha: format(fecha, 'yyyy-MM-dd'),
          tipo: 'costo_variable',
          descripcion: costo.descripcion,
          monto: costo.monto,
          esIngreso: false,
          estado: 'pendiente',
          observaciones: null,
          fuente: 'costo',
        })
      }
    } else if (costo.frecuencia === 'mensual') {
      const diaDelMes = getDate(new Date(costo.fecha))
      for (let mes = -1; mes <= 3; mes++) {
        try {
          const fechaOcurrencia = setDate(addMonths(hoy, mes), diaDelMes)
          if (fechaOcurrencia >= hoy && fechaOcurrencia <= fin) {
            eventos.push({
              id: `${costo.id}-${mes}`,
              fecha: format(fechaOcurrencia, 'yyyy-MM-dd'),
              tipo: 'costo_fijo',
              descripcion: costo.descripcion,
              monto: costo.monto,
              esIngreso: false,
              estado: 'pendiente',
              observaciones: null,
              fuente: 'costo',
            })
          }
        } catch {
          // fecha inválida
        }
      }
    }
  }

  eventos.sort((a, b) => a.fecha.localeCompare(b.fecha))

  return NextResponse.json(eventos)
}
