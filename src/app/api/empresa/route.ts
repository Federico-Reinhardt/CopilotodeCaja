import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { db } from '@/lib/db'

export async function GET() {
  const session = await getServerSession(authOptions)
  if (!session) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
  const empresaId = (session.user as any).empresaId
  const empresa = await db.empresa.findUnique({ where: { id: empresaId } })
  return NextResponse.json(empresa)
}

export async function PATCH(req: NextRequest) {
  const session = await getServerSession(authOptions)
  if (!session) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
  const empresaId = (session.user as any).empresaId
  const body = await req.json()
  const empresa = await db.empresa.update({
    where: { id: empresaId },
    data: { saldo_actual: body.saldo_actual },
  })
  return NextResponse.json(empresa)
}
