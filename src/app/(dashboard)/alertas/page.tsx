import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { redirect } from 'next/navigation'
import AlertasClient from '@/components/alertas/AlertasClient'

export default async function AlertasPage() {
  const session = await getServerSession(authOptions)
  if (!session) redirect('/login')
  return <AlertasClient />
}
