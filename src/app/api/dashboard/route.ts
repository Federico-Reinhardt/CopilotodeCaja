import { NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { db } from '@/lib/db'
import { calcularProyeccion, generarAlertas } from '@/lib/proyeccion'
import { addDays, startOfDay } from 'date-fns'

export async function GET() {
  const session = await getServerSession(authOptions)
  if (!session) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })

  const empresaId = (session.user as any).empresaId
  const hoy = startOfDay(new Date())
  const en30Dias = addDays(hoy, 30)

  const [empresa, movimientos, cheques, costos] = await Promise.all([
    db.empresa.findUnique({ where: { id: empresaId } }),
    db.financialMovement.findMany({
      where: {
        empresaId,
        fecha: { gte: hoy, lte: en30Dias },
        estado: { not: 'anulado' },
      },
      orderBy: { fecha: 'asc' },
    }),
    db.check.findMany({
      where: {
        empresaId,
        fecha_vto: { gte: hoy, lte: en30Dias },
        estado: { notIn: ['rechazado', 'anulado'] },
      },
      orderBy: { fecha_vto: 'asc' },
    }),
    db.costItem.findMany({
      where: { empresaId, activo: true },
    }),
  ])

  if (!empresa) return NextResponse.json({ error: 'Empresa no encontrada' }, { status: 404 })

  const proyeccion = calcularProyeccion(
    empresa.saldo_actual,
    movimientos,
    cheques,
    costos
  )
  const alertas = generarAlertas(empresa.saldo_actual, proyeccion)

  // Próximos 5 eventos
  const todosEventos = [
    ...movimientos.slice(0, 10).map((m) => ({
      id: m.id,
      tipo: m.tipo,
      descripcion: m.descripcion,
      monto: m.monto,
      fecha: m.fecha,
      esIngreso: m.es_ingreso,
      estado: m.estado,
      fuente: 'movimiento',
    })),
    ...cheques.slice(0, 5).map((c) => ({
      id: c.id,
      tipo: c.tipo === 'recibido' ? 'cheque_recibido' : 'cheque_emitido',
      descripcion: `Cheque #${c.numero} – ${c.contraparte}`,
      monto: c.monto,
      fecha: c.fecha_vto,
      esIngreso: c.tipo === 'recibido',
      estado: c.estado,
      fuente: 'cheque',
    })),
  ]
    .sort((a, b) => new Date(a.fecha).getTime() - new Date(b.fecha).getTime())
    .slice(0, 8)

  return NextResponse.json({
    empresa: {
      id: empresa.id,
      nombre: empresa.nombre,
      saldoActual: empresa.saldo_actual,
    },
    proyeccion: {
      saldoA7: proyeccion.saldoA7,
      saldoA15: proyeccion.saldoA15,
      saldoA30: proyeccion.saldoA30,
      primerDiaNegativo: proyeccion.primerDiaNegativo,
      faltanteTotal: proyeccion.faltanteTotal,
      llegaA30Dias: proyeccion.llegaA30Dias,
      totalIngresos30: proyeccion.totalIngresos30,
      totalEgresos30: proyeccion.totalEgresos30,
      obligacionesProximas7: proyeccion.obligacionesProximas7,
      obligacionesProximas15: proyeccion.obligacionesProximas15,
      cobrosEsperados30: proyeccion.cobrosEsperados30,
      dias: proyeccion.dias,
    },
    alertas,
    proximosEventos: todosEventos,
  })
}
