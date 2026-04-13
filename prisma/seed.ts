import { PrismaClient } from '@prisma/client'
import bcrypt from 'bcryptjs'

const prisma = new PrismaClient()

async function main() {
  console.log('🌱 Iniciando seed...')

  // Limpiar datos existentes
  await prisma.costItem.deleteMany()
  await prisma.check.deleteMany()
  await prisma.financialMovement.deleteMany()
  await prisma.usuario.deleteMany()
  await prisma.empresa.deleteMany()

  // Crear empresa con saldo inicial en cero
  const empresa = await prisma.empresa.create({
    data: {
      nombre: 'Mi Empresa',
      saldo_actual: 0,
    },
  })

  // Crear usuario admin
  const hashedPassword = await bcrypt.hash('admin123', 10)
  await prisma.usuario.create({
    data: {
      email: 'admin@miempresa.com',
      password: hashedPassword,
      nombre: 'Administrador',
      empresaId: empresa.id,
    },
  })

  console.log('✅ Seed completado exitosamente')
  console.log('─────────────────────────────────')
  console.log('  Empresa: Mi Empresa')
  console.log('  Usuario: admin@miempresa.com')
  console.log('  Clave:   admin123')
  console.log('  Saldo inicial: $0')
  console.log('─────────────────────────────────')
}

main()
  .catch((e) => {
    console.error('❌ Error en seed:', e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
