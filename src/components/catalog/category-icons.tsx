'use client'

// Иконки категорий: соответствие id -> иконка lucide
import {
  Wrench,
  Bot,
  Network,
  Server,
  Boxes,
  GraduationCap,
  Ticket,
  type LucideIcon,
} from 'lucide-react'

export const CATEGORY_ICONS: Record<string, LucideIcon> = {
  skills: Wrench,
  agents: Bot,
  api: Network,
  local: Server,
  models: Boxes,
  courses: GraduationCap,
  promo: Ticket,
}
