import type { Metadata } from 'next'
import { AdminApp } from '@/components/admin/admin-app'

export const metadata: Metadata = {
  title: 'Админка — AI Копилка',
  description: 'Управление материалами каталога',
  robots: { index: false, follow: false },
}

export default function AdminPage() {
  return <AdminApp />
}
