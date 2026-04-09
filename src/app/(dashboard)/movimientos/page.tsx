import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { redirect } from 'next/navigation'
import MovimientosClient from '@/components/movimientos/MovimientosClient'

export default async function MovimientosPage() {
  const session = await getServerSession(authOptions)
  if (!session) redirect('/login')
  return <MovimientosClient />
}
