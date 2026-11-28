import type { LucideIcon } from 'lucide-react'
import { Bot, CalendarRange, Coins, HeartPulse, LayoutDashboard, Lightbulb, Map, Timer } from 'lucide-react'

export interface NavItem {
  to: string
  label: string
  icon: LucideIcon
  blurb: string
}

export interface NavGroup {
  /** Layer number from the Enervtek deck (1 Monitoring, 2 Machine health, 3 AI) */
  layer?: number
  title: string
  promise?: string
  items: NavItem[]
}

// Hackathon version, energy first: energy monitoring and savings, the AI advisor,
// then what the same meters also show about production and reliability.
export const NAV: NavGroup[] = [
  {
    layer: 1,
    title: 'Energy',
    promise: 'See where every unit of energy goes',
    items: [
      { to: '/today', label: 'Mill today', icon: LayoutDashboard, blurb: 'Energy, solar, CO₂ and output for the whole mill' },
      { to: '/energy', label: 'Energy & savings', icon: Coins, blurb: 'Cost, Rs per kg, waste and every saving, verified' },
      { to: '/map', label: 'Mill map', icon: Map, blurb: "Every machine's power draw, live, on the floor plan" },
    ],
  },
  {
    layer: 3,
    title: 'AI advisor',
    promise: 'Know which fix saves the most',
    items: [
      { to: '/advisor', label: 'Recommendations', icon: Lightbulb, blurb: 'What to fix first, what it saves, and proof the saving lasts' },
      { to: '/ask', label: 'Ask Enervtek', icon: Bot, blurb: 'Ask about your mill in plain words' },
    ],
  },
  {
    layer: 2,
    title: 'Production & reliability',
    promise: 'What the same meters also show',
    items: [
      { to: '/downtime', label: 'Downtime now', icon: Timer, blurb: 'Machines stopped right now, why, and for how long' },
      { to: '/downtime-month', label: 'Downtime this month', icon: CalendarRange, blurb: 'Every stop this month and the production it cost' },
      { to: '/health', label: 'Machine health', icon: HeartPulse, blurb: 'Electrical signs of wear, before a breakdown' },
    ],
  },
]

export const ALL_NAV = NAV.flatMap((g) => g.items)
