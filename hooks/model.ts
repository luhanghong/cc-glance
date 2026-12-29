import type { SessionRateLimit } from 'claude-code'

import type { Repo, Usage } from '../types'
import type { Settings, Toggle } from './settings'

const MINUTE = 60_000
const HOUR = 60 * MINUTE
const DAY = 24 * HOUR

const WARNING_AT = 80
const CRITICAL_AT = 95
// Early in a window a short burst looks like a fast pace, so pace counts only
// past these points, and only when it overshoots by a clear margin.
const PACE_MIN_ELAPSED = 10
const PACE_MIN_PERCENT = 20
const PACE_LIMIT = 1.1

/** Cells between two items: a blank, the separator, a blank. */
const GAP = 3
const NAME_CELLS = 24

export type Level = 'normal' | 'warning' | 'critical'

export type Meter = {
  key: Extract<Toggle, 'context' | 'five_hour' | 'weekly'>
  label: string
  title: string
  /** Null when there is no current figure. */
  percent: number | null
  /** Share used over share elapsed: above 1 runs out before the reset. */
  pace: number | null
  resetsAt: number | null
  level: Level
  /** Says in words what the level says in color. */
  note: string | null
}

export function duration(ms: number): string {
  const minutes = Math.floor(ms / MINUTE)
  if (minutes < 1) return '<1m'
  if (minutes < 60) return `${minutes}m`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return minutes % 60 ? `${hours}h${minutes % 60}m` : `${hours}h`
  const days = Math.floor(hours / 24)
  return days < 2 && hours % 24 ? `${days}d${hours % 24}h` : `${days}d`
}

/** 950, 1.3k, 700k, 1.5M */
export function count(tokens: number): string {
  if (tokens < 1000) return `${tokens}`
  if (tokens < 9_950) return `${Number((tokens / 1000).toFixed(1))}k`
  if (tokens < 999_500) return `${Math.round(tokens / 1000)}k`
  return `${Number((tokens / 1_000_000).toFixed(1))}M`
}

function levelOf(percent: number): Level {
  if (percent >= CRITICAL_AT) return 'critical'
  return percent >= WARNING_AT ? 'warning' : 'normal'
}

function contextMeter(usage: Usage | null): Meter {
  const hasFigure = usage !== null && usage.tokens !== null && usage.window > 0
  const percent = hasFigure ? Math.round((usage.tokens! / usage.window) * 100) : null
  const level = levelOf(percent ?? 0)
  return {
    key: 'context',
    label: 'ctx',
    title: 'Context',
    percent,
    pace: null,
    resetsAt: null,
    level,
    note: { normal: null, warning: 'high', critical: 'nearly full' }[level],
  }
}

const WINDOWS = [
  {
    key: 'five_hour',
    kind: 'five_hour',
    label: '5h',
    title: '5-hour limit',
    length: 5 * HOUR,
  },
  {
    key: 'weekly',
    kind: 'seven_day',
    label: '7d',
    title: 'Weekly limit',
    length: 7 * DAY,
  },
] as const

function limitMeter(
  { key, kind, label, title, length }: (typeof WINDOWS)[number],
  limits: readonly SessionRateLimit[],
  now: number,
): Meter {
  const empty: Meter = {
    key,
    label,
    title,
    percent: null,
    pace: null,
    resetsAt: null,
    level: 'normal',
    note: null,
  }
  const limit = limits.find(l => l.kind === kind)
  if (!limit) return empty

  const percent = Math.round(limit.percentUsed)
  const resetsAt = limit.resetsAt ? Date.parse(limit.resetsAt) : NaN
  let level = levelOf(percent)
  let note = { normal: null, warning: 'high', critical: 'near limit' }[level]
  if (percent >= 100) note = 'at limit'
  if (Number.isNaN(resetsAt)) return { ...empty, percent, level, note }
  // The window has reset since the last response, so the figure is obsolete.
  if (resetsAt <= now) return empty

  const elapsedMs = Math.min(length, Math.max(0, length - (resetsAt - now)))
  const elapsed = (elapsedMs / length) * 100
  const pace = elapsed > 0 ? limit.percentUsed / elapsed : null
  if (
    pace !== null &&
    pace >= PACE_LIMIT &&
    elapsed >= PACE_MIN_ELAPSED &&
    percent >= PACE_MIN_PERCENT &&
    percent < 100
  ) {
    const left = (elapsedMs * (100 - limit.percentUsed)) / limit.percentUsed
    note = `out in ${duration(left)}`
    if (level === 'normal') level = 'warning'
  }
  return { ...empty, percent, pace, resetsAt, level, note }
}

export function metersOf(usage: Usage | null, now: number): Meter[] {
  const limits = usage?.limits ?? []
  // A response without limits means a plan that has none: leave them out.
  const hasNoLimits = limits.length === 0 && usage?.hasAnswered === true
  return [
    contextMeter(usage),
    ...(hasNoLimits ? [] : WINDOWS.map(w => limitMeter(w, limits, now))),
  ]
}

/** How many of a bar's steps are filled: none only at 0, all only at 100. */
export function filledSteps({ percent }: Meter, steps: number): number {
  if (!percent) return 0
  if (percent >= 100) return steps
  return Math.min(steps - 1, Math.max(1, Math.round((percent / 100) * steps)))
}

const short = (name: string) =>
  name.length > NAME_CELLS ? `${name.slice(0, NAME_CELLS - 3)}...` : name

/** The page of a branch or commit on GitHub, from any spelling of the remote. */
export function githubPage(remote: string | null, ref: string | null): string | null {
  const path =
    /^(?:https:\/\/(?:[^/@]*@)?|ssh:\/\/git@|git@)github\.com[/:]([\w.-]+\/[\w.-]+?)(?:\.git)?\/?$/i.exec(
      remote ?? '',
    )?.[1]
  if (!path || !ref) return null
  return `https://github.com/${path}/tree/${ref.split('/').map(encodeURIComponent).join('/')}`
}

/** The project and its branch: the branch may be a link. */
export type Names = { before: string; branch: string; after: string }

function namesOf(repo: Repo, settings: Settings): Names | null {
  const nested = repo.nested === null ? '' : ` \u203a ${short(repo.nested)}`
  const project = settings.project ? short(repo.project) + nested : ''
  const hasBranch = settings.branch && repo.branch !== null
  if (!hasBranch) return project ? { before: project, branch: '', after: '' } : null

  const branch = short(repo.branch!)
  const unpushed = settings.unpushed && repo.unpushed ? ` \u2191${repo.unpushed}` : ''
  const marks = (repo.changes ? '*' : '') + unpushed
  return project
    ? { before: `${project} (`, branch, after: `${marks})` }
    : { before: '', branch, after: marks }
}

/** A figure and the words after it: a warning, or else the time until a reset. */
export type Item = { meter: Meter; value: string; tail: string | null }

function itemOf(meter: Meter, settings: Settings, now: number): Item {
  const reset =
    settings.resets && meter.resetsAt !== null ? duration(meter.resetsAt - now) : null
  return {
    meter,
    value: meter.percent === null ? '--' : `${meter.percent}%`,
    tail: meter.note ?? reset,
  }
}

/**
 * How the parts are laid out, by the room there is; none is ever left out. All in
 * one row, the figures in a row below the names, or the figures in as many rows
 * as they need.
 */
export type Layout = 'row' | 'two-rows' | 'wrapped'

export type Line = { names: Names | null; items: Item[]; layout: Layout }

export type Facts = { repo: Repo | null; meters: Meter[]; now: number }

/** Cells for the row, for a bar, and for the button that opens the settings. */
export type Room = { columns: number; bar: number; gear: number }

export function lineFor(
  { columns, bar, gear }: Room,
  settings: Settings,
  { repo, meters, now }: Facts,
): Line {
  const names = repo && namesOf(repo, settings)
  const items = meters.filter(m => settings[m.key]).map(m => itemOf(m, settings, now))

  const figures = items.map(
    ({ meter, value, tail }) =>
      [meter.label, value, tail].filter(Boolean).join(' ').length + bar + 1,
  )
  const namesCells = names ? [(names.before + names.branch + names.after).length] : []
  const fits = (parts: number[]) =>
    parts.reduce((sum, cells) => sum + cells + GAP, -GAP) <= columns
  const layout = fits([...namesCells, ...figures, gear])
    ? 'row'
    : names && fits(figures)
      ? 'two-rows'
      : 'wrapped'
  return { names, items, layout }
}

/** Below the project root as is, below a home folder from `~`. */
export function shortPath(path: string, root: string): string {
  const isBelow = path.startsWith(root) && /^[\\/]/.test(path.slice(root.length))
  if (isBelow) return path.slice(root.length + 1)
  return path.replace(/^(\/Users\/[^/]+|\/home\/[^/]+|\/root|[A-Za-z]:[\\/]Users[\\/][^\\/]+)/, '~')
}

export function shareOf(tokens: number, window: number): string {
  const share = window > 0 ? (tokens / window) * 100 : 0
  return share > 0 && share < 0.1 ? '<0.1%' : `${share.toFixed(1)}%`
}
