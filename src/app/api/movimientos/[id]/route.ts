import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { db } from '@/lib/db'

export async function PATCH(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  const session = await getServerSession(authOptions)
  if (!session) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
  const empresaId = (session.user as any).empresaId

  const existing = await db.financialMovement.findFirst({
    where: { id: params.id, empresaId },
  })
  if (!existing) return NextResponse.json({ error: 'No encontrado' }, { status: 404 })

  const body = await req.json()
  const movimiento = await db.financialMovement.update({
    where: { id: params.id },
    data: {
      tipo: body.tipo,
      es_ingreso: body.es_ingreso,
      descripcion: body.descripcion,
      monto: Number(body.monto),
      fecha: new Date(`${body.fecha}T12:00:00.000Z`),
      estado: body.estado,
      observaciones: body.observaciones ?? null,
    },
  })
  return NextResponse.json(movimiento)
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  const session = await getServerSession(authOptions)
  if (!session) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
  const empresaId = (session.user as any).empresaId

  const existing = await db.financialMovement.findFirst({
    where: { id: params.id, empresaId },
  })
  if (!existing) return NextResponse.json({ error: 'No encontrado' }, { status: 404 })

  await db.financialMovement.delete({ where: { id: params.id } })
  return NextResponse.json({ ok: true })
}
