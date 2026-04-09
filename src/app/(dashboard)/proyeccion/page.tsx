import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { redirect } from 'next/navigation'
import ProyeccionClient from '@/components/proyeccion/ProyeccionClient'

export default async function ProyeccionPage() {
  const session = await getServerSession(authOptions)
  if (!session) redirect('/login')
  return <ProyeccionClient />
}
