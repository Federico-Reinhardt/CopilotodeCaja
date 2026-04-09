import { NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { db } from '@/lib/db'
import { calcularProyeccion } from '@/lib/proyeccion'

export async function GET() {
  const session = await getServerSession(authOptions)
  if (!session) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
  const empresaId = (session.user as any).empresaId

  const [empresa, movimientos, cheques, costos] = await Promise.all([
    db.empresa.findUnique({ where: { id: empresaId } }),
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

  if (!empresa) return NextResponse.json({ error: 'Empresa no encontrada' }, { status: 404 })

  const resultado = calcularProyeccion(
    empresa.saldo_actual,
    movimientos,
    cheques,
    costos
  )

  return NextResponse.json(resultado)
}
