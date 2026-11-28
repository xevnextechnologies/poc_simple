// Energy & savings: where the energy and the money go, how efficient the mill is
// for the yarn it makes, what is used while production is stopped, and a ledger
// of every saving (estimated before, measured after, holding or slipping).
// Adapted from the earlier Cost & savings page onto the current card and theme
// system. All numbers come from sim/costs; rupee figures are illustrative.
import clsx from 'clsx'
import { BadgeCheck, Coins, Info, Leaf, Scale, Sun, type LucideIcon } from 'lucide-react'
import { Suspense, lazy, useMemo, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { useChartPalette, type Palette } from '../components/charts/palette'
import { FONT } from '../components/charts/theme'
import { Kpi, Panel } from '../components/ui/kit'
import { fmt, pkr } from '../lib/format'
import {
  AREA_DAY_KWH,
  BASELINE,
  BLENDED_RS,
  CLEANING_VERDICT,
  CO2,
  CO2_PER_KG_YARN,
  ESTIMATED_RS,
  LEDGER,
  PRODUCTION_TODAY,
  SAVED_TO_DATE_RS,
  SAVING_NOW_RS,
  VERIFIED_RS,
  last30,
} from '../sim/costs'
import { TARIFF } from '../sim/engine'

// ECharts is large: load it only on this page
const ReactECharts = lazy(() => import('echarts-for-react'))

type Days = ReturnType<typeof last30>
const SOLAR = '#E0A100'
const GRID = '#3D7FC4'

const dayLabel = (t: number) => new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Karachi', day: '2-digit', month: 'short' }).format(t)
const lakh = (v: number) => (v ? fmt(v / 1e5, v < 1e6 ? 1 : 0) : '0')

/** rgb(r,g,b) or #rrggbb → rgba with alpha */
function fade(c: string, a: number) {
  if (c.startsWith('#')) {
    const n = parseInt(c.slice(1), 16)
    return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`
  }
  return c.replace(/^rgb\(([^)]+)\)$/, `rgba($1,${a})`)
}

/** Shared axis / tooltip styling from the current palette */
function base(P: Palette) {
  const axisLabel = { color: P.faint, fontFamily: FONT, fontSize: 11 }
  return {
    axisLabel,
    tooltip: {
      backgroundColor: P.panel,
      borderColor: P.line,
      borderWidth: 1,
      padding: [8, 12],
      textStyle: { color: P.ink, fontFamily: FONT, fontSize: 12 },
      extraCssText: 'box-shadow: 0 8px 30px rgb(0 0 0 / 0.18); border-radius: 10px;',
    },
    valueY: (formatter: (v: number) => string, extra = {}) => ({
      type: 'value',
      axisLabel: { ...axisLabel, formatter },
      splitLine: { lineStyle: { color: P.line, type: 'dashed' } },
      ...extra,
    }),
    dayX: (days: Days, every = 6) => ({
      type: 'category',
      data: days.map((d) => dayLabel(d.t)),
      axisTick: { show: false },
      axisLine: { lineStyle: { color: P.line } },
      axisLabel: { ...axisLabel, interval: every },
    }),
  }
}

/* ------------------------------ page ------------------------------ */

export function EnergySavings() {
  const { ref, palette: P } = useChartPalette(true)
  const days = useMemo(() => last30(), [])
  const month = days.reduce((a, d) => ({ cost: a.cost + d.cost, kwh: a.kwh + d.kwh, kg: a.kg + d.kg, solar: a.solar + d.solarKwh }), { cost: 0, kwh: 0, kg: 0, solar: 0 })

  return (
    <div ref={ref}>
      <header className="flex flex-wrap items-center gap-2.5 sm:gap-3">
        <h1 className="font-display font-bold text-[22px] sm:text-[26px]">Energy & savings</h1>
        <span className="inline-flex items-center h-7 px-3 rounded-full bg-sunken text-[12px] font-semibold text-muted">Last 30 days</span>
        <span
          className="inline-flex items-center h-7 px-3 rounded-full bg-warn-bg text-[12px] font-semibold text-warn"
          title="Simulated from a real mill's electrical drawings; rupee figures are illustrative"
        >
          Illustrative figures
        </span>
      </header>

      {/* The month in four numbers */}
      <section className="grid grid-cols-2 xl:grid-cols-4 gap-3 mt-5 sm:mt-6">
        <Kpi
          icon={Coins}
          value={month.cost / 1e5}
          digits={1}
          unit="lakh Rs"
          label="Electricity cost, 30 days"
          tone="fg"
          trend={days.map((d) => d.cost)}
          trendTitle="Last 30 days"
        />
        <Kpi
          icon={Scale}
          value={month.kwh / month.kg}
          digits={2}
          unit="units / kg"
          label="Energy per kg of yarn"
          tone="brand"
          trend={days.map((d) => d.kwh / d.kg)}
          trendTitle="Last 30 days"
          hint="Lower is better. The efficiency number an energy auditor (and ISO 50001) tracks."
        />
        <Kpi
          icon={Leaf}
          value={CO2_PER_KG_YARN}
          digits={2}
          unit="kg CO₂ / kg"
          label="Carbon per kg of yarn"
          tone="fg"
          trend={days.map((d) => ((d.kwh - d.solarKwh) * CO2.grid) / d.kg)}
          trendTitle="Last 30 days"
          hint={`Grid units × an estimated ${CO2.grid} kg CO₂ per unit; solar counted as zero.`}
        />
        <Kpi
          icon={BadgeCheck}
          value={SAVING_NOW_RS / 1e5}
          digits={1}
          unit="lakh Rs"
          label="Saving now, measured, a month"
          tone="brand"
          trend={LEDGER.map((r) => r.nowRs)}
          trendTitle="Each saving"
        />
      </section>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-4 mt-4">
        <CostTrend P={P} days={days} total={month.cost} />
        <CostPerKg P={P} rsPerKg={month.cost / month.kg} />
        <SolarSaved P={P} days={days} total={month.solar * TARIFF.gridRs} share={month.solar / month.kwh} />

        <WhereEnergyGoes P={P} />
        <div className="xl:col-span-2 min-w-0">
          <UsedVsExpected P={P} days={days} />
        </div>

        <WhileStopped P={P} />
        <div className="xl:col-span-2 min-w-0">
          <Ledger P={P} />
        </div>
      </div>

      <div className="mt-5 flex gap-2.5 text-[12px] text-muted px-1">
        <Info size={14} className="text-brand shrink-0 mt-0.5" />
        <span>
          Counts electricity from the grid and the mill's own solar plant, at about Rs {TARIFF.gridRs} per grid unit. Figures are simulated from a real mill's electrical drawings
          and are illustrative; a pilot replaces them with measurements.
        </span>
      </div>
    </div>
  )
}

/* ------------------------------ pieces ------------------------------ */

function Card({ title, info, period, chips, children, className, delay = 0 }: { title: string; info: string; period: string; chips?: ReactNode; children: ReactNode; className?: string; delay?: number }) {
  return (
    <Panel
      title={title}
      delay={delay}
      className={clsx('h-full', className)}
      right={
        <span className="flex items-center gap-2 shrink-0">
          <span className="text-[11px] text-faint">{period}</span>
          <span title={info} aria-label={info} tabIndex={0} className="focus-ring rounded-full text-faint hover:text-fg cursor-help">
            <Info size={13} />
          </span>
        </span>
      }
    >
      {chips && <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[12px] -mt-2 mb-2">{chips}</div>}
      <div className="flex-1 min-h-0">{children}</div>
    </Panel>
  )
}

function Chart({ option, height }: { option: object; height: number }) {
  return (
    <Suspense fallback={<div className="skeleton rounded-lg" style={{ height }} />}>
      <ReactECharts option={option} style={{ height }} notMerge />
    </Suspense>
  )
}

function Chip({ color, label, dashed }: { color: string; label: ReactNode; dashed?: boolean }) {
  return (
    <span className="inline-flex items-center gap-1.5 whitespace-nowrap text-muted">
      {dashed ? <span className="w-3 border-t-2 border-dashed" style={{ borderColor: color }} /> : <span className="w-2 h-2 rounded-full" style={{ background: color }} />}
      {label}
    </span>
  )
}

function Stat({ icon: Icon, color, children }: { icon: LucideIcon; color: string; children: ReactNode }) {
  return (
    <span className="inline-flex items-center gap-1.5 whitespace-nowrap text-muted">
      <Icon size={12} style={{ color }} />
      {children}
    </span>
  )
}

/* ------------------------------ row 1 ------------------------------ */

function CostTrend({ P, days, total }: { P: Palette; days: Days; total: number }) {
  const b = base(P)
  const avg = total / days.length
  const option = {
    animation: false,
    grid: { left: 40, right: 12, top: 20, bottom: 22 },
    tooltip: { ...b.tooltip, trigger: 'axis', valueFormatter: (v: number) => pkr(v) },
    xAxis: { ...b.dayX(days, 9), boundaryGap: false },
    yAxis: b.valueY(lakh, { scale: true, name: 'Rs lakh', nameTextStyle: { ...b.axisLabel, padding: [0, 0, -4, 14] } }),
    series: [
      {
        name: 'Electricity cost',
        type: 'line',
        smooth: 0.4,
        symbol: 'none',
        lineStyle: { width: 2.5, color: GRID },
        areaStyle: { color: { type: 'linear', x: 0, y: 0, x2: 0, y2: 1, colorStops: [{ offset: 0, color: fade(GRID, 0.28) }, { offset: 1, color: fade(GRID, 0.02) }] } },
        data: days.map((d) => Math.round(d.cost)),
        markLine: { silent: true, symbol: 'none', lineStyle: { color: P.ink, type: 'dashed', width: 1, opacity: 0.5 }, label: { show: false }, data: [{ yAxis: Math.round(avg) }] },
      },
    ],
  }
  return (
    <Card
      title="Electricity cost"
      info="What the mill paid for electricity each day. Dashed line: the daily average."
      period="30 days"
      chips={
        <>
          <Chip color={GRID} label={<b className="text-fg num">{pkr(total)}</b>} />
          <Chip color={P.ink} label={`avg ${pkr(avg)}/day`} dashed />
        </>
      }
    >
      <Chart option={option} height={170} />
    </Card>
  )
}

function CostPerKg({ P, rsPerKg }: { P: Palette; rsPerKg: number }) {
  const b = base(P)
  const shades = [0.45, 0.65, 1, 0.3]
  const option = {
    animation: false,
    grid: { left: 36, right: 12, top: 26, bottom: 22 },
    tooltip: {
      ...b.tooltip,
      trigger: 'axis',
      axisPointer: { type: 'shadow' },
      formatter: (p: { dataIndex: number }[]) => {
        const c = PRODUCTION_TODAY[p[0].dataIndex]
        return `<b>${c.count}</b> · ${c.frames}<br/>Rs ${fmt(c.rsPerKg)} per kg · ${fmt(c.ukg, 2)} units per kg<br/>${fmt(c.kg)} kg yesterday`
      },
    },
    xAxis: { type: 'category', data: PRODUCTION_TODAY.map((c) => c.count), axisTick: { show: false }, axisLine: { lineStyle: { color: P.line } }, axisLabel: { ...b.axisLabel, fontSize: 11.5, color: P.muted } },
    yAxis: b.valueY((v) => `${v}`, { min: 0 }),
    series: [
      {
        type: 'bar',
        barWidth: 34,
        data: PRODUCTION_TODAY.map((c, i) => ({ value: Math.round(c.rsPerKg), itemStyle: { color: fade(P.brand, shades[i] ?? 0.6), borderRadius: [6, 6, 0, 0] } })),
        label: { show: true, position: 'top', formatter: (x: { value: number }) => `Rs ${x.value}`, fontFamily: FONT, fontSize: 12, fontWeight: 700, color: P.ink },
      },
    ],
  }
  return (
    <Card
      title="Cost per kg of yarn"
      info="Electricity cost for each kg of yarn, by count. Finer counts need more spinning per kg, so they cost more."
      period="Yesterday"
      chips={<Chip color={P.brand} label={<b className="text-fg num">Rs {fmt(rsPerKg)}/kg · 30-day average</b>} />}
    >
      <Chart option={option} height={170} />
    </Card>
  )
}

function SolarSaved({ P, days, total, share }: { P: Palette; days: Days; total: number; share: number }) {
  const b = base(P)
  const option = {
    animation: false,
    grid: { left: 36, right: 12, top: 20, bottom: 22 },
    tooltip: { ...b.tooltip, trigger: 'axis', axisPointer: { type: 'shadow' }, valueFormatter: (v: number) => `${pkr(v)} saved` },
    xAxis: b.dayX(days, 9),
    yAxis: b.valueY(lakh, { min: 0, name: 'Rs lakh', nameTextStyle: { ...b.axisLabel, padding: [0, 0, -4, 14] } }),
    series: [{ type: 'bar', barWidth: '60%', itemStyle: { color: SOLAR, borderRadius: [3, 3, 0, 0] }, data: days.map((d) => Math.round(d.solarKwh * TARIFF.gridRs)) }],
  }
  return (
    <Card
      title="Saved by solar"
      info="What the grid would have charged for the units the mill's own solar plant produced each day."
      period="30 days"
      chips={
        <>
          <Stat icon={Sun} color={SOLAR}>
            <b className="text-fg num">{pkr(total)}</b>
          </Stat>
          <span className="text-muted">{fmt(share * 100)}% of all units</span>
        </>
      }
    >
      <Chart option={option} height={170} />
    </Card>
  )
}

/* ------------------------------ row 2 ------------------------------ */

function WhereEnergyGoes({ P }: { P: Palette }) {
  const b = base(P)
  const total = AREA_DAY_KWH.reduce((s, a) => s + a.kwh, 0)
  const rows = [...AREA_DAY_KWH].reverse()
  const top4 = (AREA_DAY_KWH.slice(0, 4).reduce((s, a) => s + a.kwh, 0) / total) * 100
  const option = {
    animation: false,
    grid: { left: 130, right: 96, top: 4, bottom: 4 },
    tooltip: {
      ...b.tooltip,
      trigger: 'item',
      formatter: (p: { dataIndex: number }) => {
        const a = rows[p.dataIndex]
        return `<b>${a.label}</b><br/>${fmt(a.kwh * 30)} units · ${pkr(a.kwh * 30 * BLENDED_RS)} a month · ${fmt((a.kwh / total) * 100)}%`
      },
    },
    xAxis: { type: 'value', show: false, max: AREA_DAY_KWH[0].kwh * 1.02 },
    yAxis: { type: 'category', data: rows.map((a) => a.label), axisTick: { show: false }, axisLine: { show: false }, axisLabel: { ...b.axisLabel, color: P.ink, fontSize: 12, width: 122, overflow: 'truncate' } },
    series: [
      {
        type: 'bar',
        barWidth: 12,
        data: rows.map((a) => ({ value: Math.round(a.kwh), itemStyle: { color: AREA_DAY_KWH.indexOf(a) < 4 ? P.brand : fade(P.brand, 0.35), borderRadius: [0, 4, 4, 0] } })),
        label: {
          show: true,
          position: 'right',
          fontFamily: FONT,
          fontSize: 11,
          color: P.muted,
          formatter: (p: { value: number }) => `${pkr(p.value * 30 * BLENDED_RS).replace('Rs ', '')} · ${fmt((p.value / total) * 100)}%`,
        },
      },
    ],
  }
  return (
    <Card
      title="Where the energy goes"
      info="Monthly electricity by area of the mill, in rupees and share of all units. Dark bars: the four biggest areas, where savings matter most."
      period="This month"
      chips={<Chip color={P.brand} label={`Top 4 areas: ${fmt(top4)}% of all units`} />}
    >
      <Chart option={option} height={300} />
    </Card>
  )
}

function UsedVsExpected({ P, days }: { P: Palette; days: Days }) {
  const b = base(P)
  const week = days.slice(-7)
  const idx = (week.reduce((s, d) => s + d.kwh, 0) / week.reduce((s, d) => s + d.expected, 0) - 1) * 100
  const option = {
    animation: false,
    grid: { left: 52, right: 16, top: 26, bottom: 26 },
    tooltip: {
      ...b.tooltip,
      trigger: 'axis',
      formatter: (p: { dataIndex: number }[]) => {
        const d = days[p[0].dataIndex]
        const dv = (d.index - 1) * 100
        return `<b>${dayLabel(d.t)}</b> · ${fmt(d.kg)} kg yarn<br/>Used <b>${fmt(d.kwh)}</b> units<br/>Expected ${fmt(d.expected)} units<br/>${dv >= 0 ? '+' : ''}${fmt(dv, 1)}%`
      },
    },
    xAxis: { ...b.dayX(days, 6), boundaryGap: false },
    yAxis: b.valueY((v) => `${fmt(v / 1000)}k`, { scale: true, name: 'Units / day', nameTextStyle: { ...b.axisLabel, padding: [0, 0, -4, 30] } }),
    series: [
      { name: 'Expected', type: 'line', symbol: 'none', smooth: 0.3, lineStyle: { width: 2, color: GRID, type: 'dashed' }, data: days.map((d) => Math.round(d.expected)) },
      {
        name: 'Used',
        type: 'line',
        symbol: 'none',
        smooth: 0.3,
        lineStyle: { width: 2.5, color: P.alarm },
        areaStyle: { color: { type: 'linear', x: 0, y: 0, x2: 0, y2: 1, colorStops: [{ offset: 0, color: fade(P.alarm, 0.16) }, { offset: 1, color: fade(P.alarm, 0.01) }] } },
        data: days.map((d) => Math.round(d.kwh)),
        markArea: {
          silent: true,
          itemStyle: { color: P.warnTint },
          label: { show: true, position: 'insideTop', formatter: 'Ring 34 drift + card restarts', color: P.warn, fontFamily: FONT, fontSize: 11 },
          data: [[{ xAxis: dayLabel(days[20].t) }, { xAxis: dayLabel(days[29].t) }]],
        },
      },
    ],
  }
  return (
    <Card
      title="Used vs expected"
      info={`Units used each day compared with what the mill should use for the yarn it actually made. If production rises 10% and units rise 10%, nothing got worse. Expected = ${fmt(BASELINE.fixed)} fixed units + ${fmt(BASELINE.perKg, 2)} units per kg, learned from ${BASELINE.period} (the ISO 50001 energy baseline).`}
      period="30 days"
      chips={
        <>
          <Chip color={P.alarm} label="Used" />
          <Chip color={GRID} label="Expected for the yarn made" dashed />
          <span className={clsx('font-semibold num', idx > 0.5 ? 'text-warn' : 'text-brand')}>
            This week {idx >= 0 ? '+' : ''}
            {fmt(idx, 1)}%
          </span>
        </>
      }
    >
      <Chart option={option} height={300} />
    </Card>
  )
}

/* ------------------------------ row 3 ------------------------------ */

function WhileStopped({ P }: { P: Palette }) {
  const b = base(P)
  const hex = { avoidable: P.alarm, partly: P.warn, needed: fade(P.brand, 0.55), standby: P.idle }
  const areas = AREA_DAY_KWH.filter((a) => a.cleaningKwh > 50)
  const rs = (kwh: number) => kwh * 30 * TARIFF.gridRs
  const named = areas
    .filter((a) => CLEANING_VERDICT[a.id])
    .map((a) => ({ label: a.label, v: rs(a.cleaningKwh), verdict: CLEANING_VERDICT[a.id].verdict as keyof typeof hex, why: CLEANING_VERDICT[a.id].why }))
  const standby = { label: 'Machine standby', v: areas.filter((a) => !CLEANING_VERDICT[a.id]).reduce((s, a) => s + rs(a.cleaningKwh), 0), verdict: 'standby' as const, why: 'Small loads on stopped machines.' }
  const rows = [...named, standby].sort((a, c) => a.v - c.v)
  const total = rows.reduce((s, r) => s + r.v, 0)
  const avoid = rows.filter((r) => r.verdict === 'avoidable' || r.verdict === 'partly').reduce((s, r) => s + r.v, 0)
  const option = {
    animation: false,
    grid: { left: 130, right: 64, top: 4, bottom: 4 },
    tooltip: { ...b.tooltip, trigger: 'item', formatter: (p: { dataIndex: number }) => `<b>${rows[p.dataIndex].label}</b><br/>${pkr(rows[p.dataIndex].v)} a month<br/>${rows[p.dataIndex].why}` },
    xAxis: { type: 'value', show: false, max: Math.max(...rows.map((r) => r.v)) * 1.05 },
    yAxis: { type: 'category', data: rows.map((r) => r.label), axisTick: { show: false }, axisLine: { show: false }, axisLabel: { ...b.axisLabel, color: P.ink, fontSize: 12, width: 122, overflow: 'truncate' } },
    series: [
      {
        type: 'bar',
        barWidth: 14,
        data: rows.map((r) => ({ value: Math.round(r.v), itemStyle: { color: hex[r.verdict], borderRadius: [0, 4, 4, 0] } })),
        label: { show: true, position: 'right', fontFamily: FONT, fontSize: 11, fontWeight: 600, color: P.ink, formatter: (p: { value: number }) => pkr(p.value).replace('Rs ', '') },
      },
    ],
  }
  return (
    <Card
      title="Used while stopped"
      info="Cost of the power used during the 3-hour night cleaning (01:00–04:00), when production is stopped. Humidity has to be held, so some of it is needed."
      period="Per month"
      chips={
        <span className="text-muted">
          <b className="text-fg num">{pkr(total)}</b> total · <b className="text-alarm num">{pkr(avoid)}</b> avoidable
        </span>
      }
    >
      <Chart option={option} height={220} />
      <div className="flex flex-wrap gap-x-4 gap-y-1 text-[12px] mt-2">
        <Chip color={hex.avoidable} label="Avoidable" />
        <Chip color={hex.partly} label="Partly avoidable" />
        <Chip color={hex.needed} label="Needed" />
        <Chip color={hex.standby} label="Standby" />
      </div>
    </Card>
  )
}

const SHORT: Record<string, string> = { lights: 'Lighting timer', 'ac-night': 'AC night setting', 'waste-plant': 'Waste plant off' }

function Ledger({ P }: { P: Palette }) {
  const b = base(P)
  const beat = (VERIFIED_RS / ESTIMATED_RS - 1) * 100
  const est = fade(P.idle, 0.55)
  const measured = fade(P.brand, 0.5)
  const option = {
    animation: false,
    grid: { left: 44, right: 12, top: 30, bottom: 24 },
    tooltip: { ...b.tooltip, trigger: 'axis', axisPointer: { type: 'shadow' }, valueFormatter: (v: number) => `${pkr(v)} / month` },
    xAxis: { type: 'category', data: LEDGER.map((r) => SHORT[r.id] ?? r.action), axisTick: { show: false }, axisLine: { lineStyle: { color: P.line } }, axisLabel: { ...b.axisLabel, fontSize: 12, color: P.ink } },
    yAxis: b.valueY((v) => (v ? `${fmt(v / 1e5, 1)}` : '0'), { name: 'Rs lakh / month', nameTextStyle: { ...b.axisLabel, padding: [0, 0, -4, 40] } }),
    series: [
      { name: 'Estimated before', type: 'bar', barWidth: 22, barGap: '25%', itemStyle: { color: est, borderRadius: [4, 4, 0, 0] }, data: LEDGER.map((r) => r.estRs) },
      { name: 'Measured after', type: 'bar', barWidth: 22, itemStyle: { color: measured, borderRadius: [4, 4, 0, 0] }, data: LEDGER.map((r) => r.verifiedRs) },
      {
        name: 'Saving now',
        type: 'bar',
        barWidth: 22,
        data: LEDGER.map((r) => ({ value: r.nowRs, itemStyle: { color: r.status === 'slipping' ? P.warn : P.brand, borderRadius: [4, 4, 0, 0] } })),
        label: { show: true, position: 'top', fontFamily: FONT, fontSize: 12, fontWeight: 700, color: P.ink, formatter: (p: { value: number }) => pkr(p.value).replace('Rs ', '') },
      },
    ],
  }
  return (
    <Card
      title="Savings ledger"
      info={`Every fix: the saving estimated before the work, the saving measured after it, and what it is saving now. Estimates are kept low on purpose; so far measured savings came in ${fmt(beat)}% higher.`}
      period="Per month"
      chips={
        <>
          <Chip color={est} label="Estimated" />
          <Chip color={measured} label="Measured" />
          <Chip color={P.brand} label="Saving now" />
          <Chip color={P.warn} label="Slipping" />
          <span className="text-muted">
            <b className="text-fg num">{pkr(SAVING_NOW_RS)}/mo</b> now · {pkr(SAVED_TO_DATE_RS)} saved so far
          </span>
        </>
      }
    >
      <Chart option={option} height={220} />
      <div className="divide-y divide-line mt-1">
        {LEDGER.map((r) => (
          <div key={r.id} className="grid grid-cols-[1fr_auto] md:grid-cols-[1.6fr_1fr_auto] gap-x-4 gap-y-0.5 py-2 text-[12px] items-center">
            <span className="font-semibold text-[13px] truncate">{r.action}</span>
            <span className="text-muted hidden md:block truncate">
              since {r.done.toLowerCase()} · cost {r.costRs ? pkr(r.costRs) : 'nothing'}
            </span>
            {r.status === 'holding' ? (
              <span className="inline-flex items-center gap-1.5 font-semibold text-brand justify-self-end">
                <span className="w-2 h-2 rounded-full bg-brand" /> Holding
              </span>
            ) : (
              <Link to={`/advisor#${r.insightId}`} className="inline-flex items-center gap-1.5 font-semibold text-warn justify-self-end hover:underline">
                <span className="w-2 h-2 rounded-full bg-warn" /> Slipping: see why
              </Link>
            )}
          </div>
        ))}
      </div>
    </Card>
  )
}
