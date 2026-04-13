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

  const where: any = { empresaId }
  if (tipo) where.tipo = tipo

  const costos = await db.costItem.findMany({
    where,
    orderBy: { descripcion: 'asc' },
  })
  return NextResponse.json(costos)
}

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions)
  if (!session) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
  const empresaId = (session.user as any).empresaId

  const body = await req.json()
  const costo = await db.costItem.create({
    data: {
      empresaId,
      tipo: body.tipo,
      descripcion: body.descripcion,
      categoria: body.categoria,
      monto: Number(body.monto),
      frecuencia: body.frecuencia ?? null,
      fecha: new Date(`${body.fecha}T12:00:00.000Z`),
      activo: body.activo !== false,
    },
  })
  return NextResponse.json(costo, { status: 201 })
}
