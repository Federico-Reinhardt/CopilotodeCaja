import { PrismaClient } from '@prisma/client'
import bcrypt from 'bcryptjs'
import { addDays } from 'date-fns'

const prisma = new PrismaClient()

// Fecha base: 8 de Abril de 2026
const HOY = new Date('2026-04-08T12:00:00.000Z')
const d = (dias: number) => addDays(HOY, dias)

async function main() {
  console.log('🌱 Iniciando seed...')

  // Limpiar datos existentes
  await prisma.costItem.deleteMany()
  await prisma.check.deleteMany()
  await prisma.financialMovement.deleteMany()
  await prisma.usuario.deleteMany()
  await prisma.empresa.deleteMany()

  // Crear empresa
  const empresa = await prisma.empresa.create({
    data: {
      nombre: 'Distribuidora El Sur S.R.L.',
      saldo_actual: 3200000, // $3.200.000 ARS
    },
  })

  // Crear usuario admin
  const hashedPassword = await bcrypt.hash('admin123', 10)
  await prisma.usuario.create({
    data: {
      email: 'admin@elsur.com',
      password: hashedPassword,
      nombre: 'Claudia Méndez',
      empresaId: empresa.id,
    },
  })

  // ─── CUENTAS POR COBRAR ────────────────────────────────────────────────────
  const cobros = [
    {
      tipo: 'cobro',
      es_ingreso: true,
      descripcion: 'Cobro Supermercado Familiar – Factura #2891',
      monto: 1200000,
      fecha: d(2), // Apr 10
      estado: 'confirmado',
      observaciones: 'Cliente frecuente, paga puntual',
    },
    {
      tipo: 'cobro',
      es_ingreso: true,
      descripcion: 'Cobro Almacén Central – Factura #2876',
      monto: 450000,
      fecha: d(4), // Apr 12
      estado: 'pendiente',
    },
    {
      tipo: 'cobro',
      es_ingreso: true,
      descripcion: 'Cobro RestoCo S.A. – Factura #2880',
      monto: 320000,
      fecha: d(7), // Apr 15
      estado: 'pendiente',
      observaciones: 'Pendiente confirmación cliente',
    },
    {
      tipo: 'cobro',
      es_ingreso: true,
      descripcion: 'Cobro Distribuidora Norte – Factura #2883',
      monto: 780000,
      fecha: d(10), // Apr 18
      estado: 'pendiente',
    },
    {
      tipo: 'cobro',
      es_ingreso: true,
      descripcion: 'Cobro Supermercado Familiar – Factura #2904',
      monto: 1100000,
      fecha: d(14), // Apr 22
      estado: 'pendiente',
    },
    {
      tipo: 'cobro',
      es_ingreso: true,
      descripcion: 'Cobro El Abasto – Factura #2897',
      monto: 560000,
      fecha: d(17), // Apr 25
      estado: 'pendiente',
    },
    {
      tipo: 'cobro',
      es_ingreso: true,
      descripcion: 'Cobro Almacén Central – Factura #2910',
      monto: 390000,
      fecha: d(24), // May 2
      estado: 'pendiente',
    },
    {
      tipo: 'cobro',
      es_ingreso: true,
      descripcion: 'Cobro RestoCo S.A. – Factura #2915',
      monto: 280000,
      fecha: d(27), // May 5
      estado: 'pendiente',
    },
  ]

  // ─── CUENTAS POR PAGAR ────────────────────────────────────────────────────
  const pagos = [
    {
      tipo: 'proveedor',
      es_ingreso: false,
      descripcion: 'Pago Proveedor Alimentos SA – Factura #9482',
      monto: 950000,
      fecha: d(1), // Apr 9
      estado: 'confirmado',
      observaciones: 'Vence sin mora',
    },
    {
      tipo: 'sueldo',
      es_ingreso: false,
      descripcion: 'Sueldos Abril – 4 empleados',
      monto: 2800000,
      fecha: d(2), // Apr 10
      estado: 'confirmado',
      observaciones: 'Acreditación bancaria',
    },
    {
      tipo: 'impuesto',
      es_ingreso: false,
      descripcion: 'IVA Posición Marzo 2026',
      monto: 380000,
      fecha: d(4), // Apr 12
      estado: 'pendiente',
      observaciones: 'AFIP – Vencimiento original',
    },
    {
      tipo: 'proveedor',
      es_ingreso: false,
      descripcion: 'Pago Bebidas del Sur – Factura #7714',
      monto: 620000,
      fecha: d(7), // Apr 15
      estado: 'pendiente',
    },
    {
      tipo: 'impuesto',
      es_ingreso: false,
      descripcion: 'Cargas Sociales – Empleados Abril',
      monto: 85000,
      fecha: d(12), // Apr 20
      estado: 'pendiente',
    },
    {
      tipo: 'impuesto',
      es_ingreso: false,
      descripcion: 'IIBB (Ingresos Brutos) – Anticipo Abril',
      monto: 210000,
      fecha: d(14), // Apr 22
      estado: 'pendiente',
    },
    {
      tipo: 'impuesto',
      es_ingreso: false,
      descripcion: 'Servicio contable – Honorarios Abril',
      monto: 95000,
      fecha: d(12), // Apr 20
      estado: 'pendiente',
    },
    {
      tipo: 'sueldo',
      es_ingreso: false,
      descripcion: 'Sueldos Mayo – 4 empleados',
      monto: 2800000,
      fecha: d(23), // May 1
      estado: 'pendiente',
      observaciones: 'Fecha tentativa',
    },
    {
      tipo: 'proveedor',
      es_ingreso: false,
      descripcion: 'Pago Proveedor Lácteos Unidos – Factura #4401',
      monto: 340000,
      fecha: d(26), // May 4
      estado: 'pendiente',
    },
  ]

  for (const mov of [...cobros, ...pagos]) {
    await prisma.financialMovement.create({
      data: { ...mov, empresaId: empresa.id },
    })
  }

  // ─── CHEQUES ──────────────────────────────────────────────────────────────
  const cheques = [
    // Recibidos (a cobrar)
    {
      tipo: 'recibido',
      numero: '00284751',
      banco: 'Banco Galicia',
      monto: 750000,
      fecha_emision: d(-5),
      fecha_vto: d(6), // Apr 14
      contraparte: 'Supermercado Familiar S.A.',
      estado: 'pendiente',
      observaciones: 'En cartera – a depositar',
    },
    {
      tipo: 'recibido',
      numero: '00193820',
      banco: 'BBVA Argentina',
      monto: 420000,
      fecha_emision: d(-3),
      fecha_vto: d(13), // Apr 21
      contraparte: 'El Abasto S.R.L.',
      estado: 'pendiente',
    },
    {
      tipo: 'recibido',
      numero: '00374590',
      banco: 'Banco Nación',
      monto: 330000,
      fecha_emision: d(0),
      fecha_vto: d(25), // May 3
      contraparte: 'Distribuidora Norte S.R.L.',
      estado: 'pendiente',
    },
    // Emitidos (a pagar)
    {
      tipo: 'emitido',
      numero: '00501234',
      banco: 'Banco Galicia',
      monto: 480000,
      fecha_emision: d(-2),
      fecha_vto: d(10), // Apr 18
      contraparte: 'Lácteos SA',
      estado: 'pendiente',
      observaciones: 'Pago materia prima',
    },
    {
      tipo: 'emitido',
      numero: '00501235',
      banco: 'Banco Galicia',
      monto: 290000,
      fecha_emision: d(0),
      fecha_vto: d(16), // Apr 24
      contraparte: 'Panificadora del Sur S.R.L.',
      estado: 'pendiente',
    },
  ]

  for (const cheque of cheques) {
    await prisma.check.create({
      data: { ...cheque, empresaId: empresa.id },
    })
  }

  // ─── COSTOS FIJOS ─────────────────────────────────────────────────────────
  const costosFijos = [
    {
      tipo: 'fijo',
      descripcion: 'Alquiler depósito y local comercial',
      categoria: 'alquiler',
      monto: 650000,
      frecuencia: 'mensual',
      fecha: new Date('2026-04-25T12:00:00.000Z'), // día 25 de cada mes
      activo: true,
    },
    {
      tipo: 'fijo',
      descripcion: 'Servicios (electricidad, gas, internet)',
      categoria: 'servicios',
      monto: 120000,
      frecuencia: 'mensual',
      fecha: new Date('2026-04-15T12:00:00.000Z'), // día 15 de cada mes
      activo: true,
    },
    {
      tipo: 'fijo',
      descripcion: 'Seguro de mercadería y rodados',
      categoria: 'otro',
      monto: 85000,
      frecuencia: 'mensual',
      fecha: new Date('2026-05-05T12:00:00.000Z'), // día 5 de cada mes
      activo: true,
    },
  ]

  // ─── COSTOS VARIABLES ─────────────────────────────────────────────────────
  const costosVariables = [
    {
      tipo: 'variable',
      descripcion: 'Mantenimiento y reparación vehículos',
      categoria: 'mantenimiento',
      monto: 180000,
      frecuencia: null,
      fecha: d(9), // Apr 17
      activo: true,
    },
    {
      tipo: 'variable',
      descripcion: 'Material de embalaje y packaging',
      categoria: 'otro',
      monto: 95000,
      frecuencia: null,
      fecha: d(20), // Apr 28
      activo: true,
    },
    {
      tipo: 'variable',
      descripcion: 'Gastos de representación y viáticos',
      categoria: 'otro',
      monto: 65000,
      frecuencia: null,
      fecha: d(15), // Apr 23
      activo: true,
    },
  ]

  for (const costo of [...costosFijos, ...costosVariables]) {
    await prisma.costItem.create({
      data: { ...costo, empresaId: empresa.id },
    })
  }

  console.log('✅ Seed completado exitosamente')
  console.log('─────────────────────────────────')
  console.log('  Empresa: Distribuidora El Sur S.R.L.')
  console.log('  Usuario: admin@elsur.com')
  console.log('  Clave:   admin123')
  console.log('  Saldo inicial: $3.200.000')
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
