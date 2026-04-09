import { NextAuthOptions } from 'next-auth'
import CredentialsProvider from 'next-auth/providers/credentials'
import bcrypt from 'bcryptjs'
import { db } from './db'

export const authOptions: NextAuthOptions = {
  providers: [
    CredentialsProvider({
      name: 'Credenciales',
      credentials: {
        email: { label: 'Email', type: 'email' },
        password: { label: 'Contraseña', type: 'password' },
      },
      async authorize(credentials) {
        if (!credentials?.email || !credentials?.password) return null

        const usuario = await db.usuario.findUnique({
          where: { email: credentials.email },
          include: { empresa: true },
        })

        if (!usuario) return null

        const passwordValida = await bcrypt.compare(
          credentials.password,
          usuario.password
        )
        if (!passwordValida) return null

        return {
          id: usuario.id,
          email: usuario.email,
          name: usuario.nombre,
          empresaId: usuario.empresaId,
          empresaNombre: usuario.empresa.nombre,
        }
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.empresaId = (user as any).empresaId
        token.empresaNombre = (user as any).empresaNombre
      }
      return token
    },
    async session({ session, token }) {
      if (session.user) {
        (session.user as any).empresaId = token.empresaId
        ;(session.user as any).empresaNombre = token.empresaNombre
      }
      return session
    },
  },
  pages: {
    signIn: '/login',
  },
  session: {
    strategy: 'jwt',
  },
}
