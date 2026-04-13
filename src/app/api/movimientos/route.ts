import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { db } from '@/lib/db'

export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions)
  if (!session) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
  const empresaId = (session.user as any).empresaId

  const { searchParams } = new URL(req.url)
  const tipo = searchParams.get('tipo')
  const esIngreso = searchParams.get('es_ingreso')

  const where: any = { empresaId }
  if (tipo) where.tipo = tipo
  if (esIngreso !== null) where.es_ingreso = esIngreso === 'true'

  const movimientos = await db.financialMovement.findMany({
    where,
    orderBy: { fecha: 'asc' },
  })
  return NextResponse.json(movimientos)
}

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions)
  if (!session) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
  const empresaId = (session.user as any).empresaId

  const body = await req.json()
  const movimiento = await db.financialMovement.create({
    data: {
      empresaId,
      tipo: body.tipo,
      es_ingreso: body.es_ingreso,
      descripcion: body.descripcion,
      monto: Number(body.monto),
      fecha: new Date(`${body.fecha}T12:00:00.000Z`),
      estado: body.estado ?? 'pendiente',
      observaciones: body.observaciones ?? null,
    },
  })
  return NextResponse.json(movimiento, { status: 201 })
}
