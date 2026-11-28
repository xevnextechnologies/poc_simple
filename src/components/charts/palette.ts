// Chart colours: the fixed light deck colours, or the current theme's colours
// read from the CSS variables around an element. Shared by the proof charts and
// the Energy & savings page.
import { useLayoutEffect, useRef, useState } from 'react'
import { C } from './theme'

export interface Palette {
  grid: string
  brand: string
  brandDark: string
  ink: string
  muted: string
  faint: string
  line: string
  warn: string
  alarm: string
  mint: string
  amber: string
  idle: string
  /** Tooltip background and the border around highlighted points */
  panel: string
  warnTint: string
  gridTint: string
  animate: boolean
}

/** The original light deck colours (used by pages not yet on the theme system) */
export const LIGHT: Palette = {
  ...C,
  amber: '#E0A100',
  idle: '#A3ADA7',
  panel: '#fff',
  warnTint: 'rgba(169,104,19,0.10)',
  gridTint: 'rgba(61,127,196,0.12)',
  animate: false,
}

/** The current theme's colours, read from the CSS variables around `el` */
export function readPalette(el: HTMLElement): Palette {
  const cs = getComputedStyle(el)
  const parts = (n: string) => cs.getPropertyValue(`--${n}`).trim().split(/\s+/).join(',')
  const rgb = (n: string) => `rgb(${parts(n)})`
  const rgba = (n: string, a: number) => `rgba(${parts(n)},${a})`
  return {
    grid: C.grid,
    brand: rgb('brand'),
    brandDark: rgb('fg'),
    ink: rgb('fg'),
    muted: rgb('muted'),
    faint: rgb('faint'),
    line: rgb('line'),
    warn: rgb('warn'),
    alarm: rgb('alarm'),
    mint: rgba('brand', 0.15),
    amber: rgb('warn'),
    idle: rgb('faint'),
    panel: rgb('sunken'),
    warnTint: rgba('warn', 0.12),
    gridTint: 'rgba(61,127,196,0.18)',
    animate: true,
  }
}

/**
 * The palette for charts inside `ref`. `themed` (or, left out, sitting on a
 * theme-dark page) reads the current theme and recolours when the presenter
 * switches theme; otherwise the fixed light colours.
 */
export function useChartPalette<T extends HTMLElement = HTMLDivElement>(themed?: boolean) {
  const ref = useRef<T>(null)
  const [palette, setPalette] = useState<Palette>(LIGHT)

  useLayoutEffect(() => {
    const el = ref.current
    if (!el || !(themed ?? !!el.closest('.theme-dark'))) return
    setPalette(readPalette(el))
    const onTheme = () => setPalette(readPalette(el))
    window.addEventListener('themechange', onTheme)
    return () => window.removeEventListener('themechange', onTheme)
  }, [themed])

  return { ref, palette }
}
