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

  const existing = await db.check.findFirst({ where: { id: params.id, empresaId } })
  if (!existing) return NextResponse.json({ error: 'No encontrado' }, { status: 404 })

  const body = await req.json()
  const cheque = await db.check.update({
    where: { id: params.id },
    data: {
      tipo: body.tipo,
      numero: body.numero,
      banco: body.banco,
      monto: Number(body.monto),
      fecha_emision: new Date(`${body.fecha_emision}T12:00:00.000Z`),
      fecha_vto: new Date(`${body.fecha_vto}T12:00:00.000Z`),
      contraparte: body.contraparte,
      estado: body.estado,
      observaciones: body.observaciones ?? null,
    },
  })
  return NextResponse.json(cheque)
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  const session = await getServerSession(authOptions)
  if (!session) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
  const empresaId = (session.user as any).empresaId

  const existing = await db.check.findFirst({ where: { id: params.id, empresaId } })
  if (!existing) return NextResponse.json({ error: 'No encontrado' }, { status: 404 })

  await db.check.delete({ where: { id: params.id } })
  return NextResponse.json({ ok: true })
}
