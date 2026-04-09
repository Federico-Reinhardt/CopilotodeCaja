import { format, parseISO } from 'date-fns'
import { es } from 'date-fns/locale'
import clsx, { ClassValue } from 'clsx'

export function cn(...inputs: ClassValue[]) {
  return clsx(inputs)
}

export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('es-AR', {
    style: 'currency',
    currency: 'ARS',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount)
}

export function formatDate(date: Date | string): string {
  const d = typeof date === 'string' ? parseISO(date) : date
  return format(d, 'dd/MM/yyyy')
}

export function formatDateLong(date: Date | string): string {
  const d = typeof date === 'string' ? parseISO(date) : date
  return format(d, "d 'de' MMMM yyyy", { locale: es })
}

export function formatDateShort(date: Date | string): string {
  const d = typeof date === 'string' ? parseISO(date) : date
  return format(d, 'dd MMM', { locale: es })
}

export const TIPO_LABELS: Record<string, string> = {
  cobro: 'Cobro',
  pago: 'Pago',
  impuesto: 'Impuesto',
  sueldo: 'Sueldo',
  proveedor: 'Proveedor',
  otro: 'Otro',
  cheque_recibido: 'Cheque recibido',
  cheque_emitido: 'Cheque emitido',
  costo_fijo: 'Costo fijo',
  costo_variable: 'Costo variable',
}

export const TIPO_COLORS: Record<string, string> = {
  cobro: 'emerald',
  pago: 'red',
  impuesto: 'orange',
  sueldo: 'blue',
  proveedor: 'purple',
  cheque_recibido: 'teal',
  cheque_emitido: 'rose',
  costo_fijo: 'slate',
  costo_variable: 'amber',
  otro: 'gray',
}

export const ESTADO_LABELS: Record<string, string> = {
  pendiente: 'Pendiente',
  confirmado: 'Confirmado',
  vencido: 'Vencido',
  anulado: 'Anulado',
  acreditado: 'Acreditado',
  depositado: 'Depositado',
  rechazado: 'Rechazado',
}

export const CATEGORIA_LABELS: Record<string, string> = {
  alquiler: 'Alquiler',
  servicios: 'Servicios',
  sueldos: 'Sueldos',
  impuestos: 'Impuestos',
  marketing: 'Marketing',
  mantenimiento: 'Mantenimiento',
  otro: 'Otro',
}
