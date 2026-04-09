import type { Metadata } from 'next'
import './globals.css'
import SessionProviderWrapper from '@/components/layout/SessionProvider'

export const metadata: Metadata = {
  title: 'Copiloto de Caja',
  description: 'Gestión de tesorería y proyección de caja para pymes argentinas',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="es">
      <body>
        <SessionProviderWrapper>{children}</SessionProviderWrapper>
      </body>
    </html>
  )
}
