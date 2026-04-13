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

  const cheques = await db.check.findMany({
    where,
    orderBy: { fecha_vto: 'asc' },
  })
  return NextResponse.json(cheques)
}

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions)
  if (!session) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
  const empresaId = (session.user as any).empresaId

  const body = await req.json()
  const cheque = await db.check.create({
    data: {
      empresaId,
      tipo: body.tipo,
      numero: body.numero,
      banco: body.banco,
      monto: Number(body.monto),
      fecha_emision: new Date(`${body.fecha_emision}T12:00:00.000Z`),
      fecha_vto: new Date(`${body.fecha_vto}T12:00:00.000Z`),
      contraparte: body.contraparte,
      estado: body.estado ?? 'pendiente',
      observaciones: body.observaciones ?? null,
    },
  })
  return NextResponse.json(cheque, { status: 201 })
}
