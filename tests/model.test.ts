import { expect, test } from 'claude-code/testing'

import { filledSteps, githubPage, lineFor, metersOf, shortPath } from '../hooks/model'
import { settingsFrom } from '../hooks/settings'
import type { Repo, Usage } from '../types'

const HOUR = 3_600_000
const NOW = Date.parse('2026-01-15T12:00:00Z')
const inHours = (h: number) => new Date(NOW + h * HOUR).toISOString()

const usage = (five: number, resetsInHours: number, percent = 34): Usage => ({
  hasAnswered: true,
  model: 'claude-opus-5-6',
  tokens: percent * 7_000,
  window: 700_000,
  compactsAt: 667_000,
  limits: [
    { kind: 'five_hour', percentUsed: five, resetsAt: inHours(resetsInHours) },
    { kind: 'seven_day', percentUsed: 41, resetsAt: inHours(84) },
  ],
  cacheExpiresAt: null,
  parts: [],
  memoryFiles: [],
  agents: [],
})
const fiveHour = (five: number, resetsInHours: number) =>
  metersOf(usage(five, resetsInHours), NOW)[1]!

test('pace warns only when the window will run out early', () => {
  // 40% of the window gone, 60% used: the rest lasts 1h20m of the 3h left.
  expect(fiveHour(60, 3).note).toBe('out in 1h20m')
  expect(fiveHour(60, 3).level).toBe('warning')
  expect(fiveHour(35, 3).level).toBe('normal')
  // A burst in the first minutes is no trend.
  expect(fiveHour(19, 4.4).level).toBe('normal')
  expect(fiveHour(30, 4.9).level).toBe('normal')
})

test('levels carry words, not color alone', () => {
  expect(fiveHour(82, 0.5).note).toBe('high')
  expect(fiveHour(96, 0.1).note).toBe('near limit')
  expect(fiveHour(100, 2).note).toBe('at limit')
  expect(fiveHour(100, 2).level).toBe('critical')
})

test('a figure from before the reset is not shown', () => {
  expect(fiveHour(90, -0.1).percent).toBe(null)
  expect(fiveHour(90, -0.1).level).toBe('normal')
})

test('limits show as unknown before a response, and not at all without a plan', () => {
  expect(metersOf(null, NOW).map(m => m.percent)).toEqual([null, null, null])
  const noPlan = { ...usage(0, 1), limits: [] }
  expect(metersOf(noPlan, NOW).map(m => m.key)).toEqual(['context'])
})

test('the context counts against the auto-compact window', () => {
  const ctx = (tokens: number, window: number) =>
    metersOf({ ...usage(0, 1), tokens, window }, NOW)[0]!
  expect([ctx(350_000, 700_000).percent, ctx(350_000, 1_000_000).percent]).toEqual([50, 35])
  expect(ctx(660_000, 700_000).level).toBe('warning')
  expect(ctx(667_000, 700_000).level).toBe('critical')
})

test('the bar is empty only at 0 and full only at 100', () => {
  const filled = (five: number) => filledSteps(fiveHour(five, 2.5), 6)
  expect([0, 2, 34, 98, 100, 130].map(filled)).toEqual([0, 1, 2, 5, 6, 6])
})

const repo: Repo = {
  project: 'demo',
  nested: null,
  branch: 'main',
  page: null,
  changes: 2,
  unpushed: 3,
}

function lineAt(
  columns: number,
  { u = usage(23, 2), names: shown = repo, options = {} as Record<string, boolean> } = {},
) {
  const facts = { repo: shown, meters: metersOf(u, NOW), now: NOW }
  const line = lineFor({ columns, bar: 10, gear: 2 }, settingsFrom(options), facts)
  const items = line.items.map(i =>
    [i.meter.label, i.value, i.tail].filter(Boolean).join(' '),
  )
  const names = line.names && Object.values(line.names).join('')
  return [line.layout, names, ...items].filter(Boolean).join(' | ')
}

test('a narrowing panel changes the layout and leaves nothing out', () => {
  const parts = 'demo (main* \u21913) | ctx 34% | 5h 23% 2h | 7d 41% 3d'
  expect(lineAt(87)).toBe(`row | ${parts}`)
  expect(lineAt(86)).toBe(`two-rows | ${parts}`)
  expect(lineAt(64)).toBe(`two-rows | ${parts}`)
  expect(lineAt(63)).toBe(`wrapped | ${parts}`)
  expect(lineAt(1)).toBe(`wrapped | ${parts}`)

  const u = usage(96, 0.4, 97)
  expect(lineAt(1, { u })).toMatch(/ctx 97% nearly full \| 5h 96% near limit \| 7d 41% 3d$/)
})

test('long names are cut', () => {
  const names = { ...repo, project: 'p'.repeat(40), branch: 'b'.repeat(40) }
  expect(lineAt(1, { names })).toContain(
    `${'p'.repeat(21)}... (${'b'.repeat(21)}...* \u21913)`,
  )
})

test('what is turned off stays out of the line', () => {
  const at = (...off: string[]) =>
    lineAt(100, { options: Object.fromEntries(off.map(key => [key, false])) })
  expect(at('unpushed', 'context', 'weekly')).toBe('row | demo (main*) | 5h 23% 2h')
  expect(at('project', 'resets', 'context')).toBe('row | main* \u21913 | 5h 23% | 7d 41%')
  expect(at('branch', 'five_hour', 'weekly')).toBe('row | demo | ctx 34%')
  expect(at('project', 'branch')).toBe('row | ctx 34% | 5h 23% 2h | 7d 41% 3d')
})

test('paths are cut to what tells them apart', () => {
  expect(shortPath('C:\\work\\demo\\docs\\AGENTS.md', 'C:\\work\\demo')).toBe('docs\\AGENTS.md')
  expect(shortPath('C:\\work\\demo-2\\AGENTS.md', 'C:\\work\\demo')).toBe('C:\\work\\demo-2\\AGENTS.md')
  expect(shortPath('/home/me/.claude/CLAUDE.md', '/srv/app')).toBe('~/.claude/CLAUDE.md')
})

test('another repository is named after the project', () => {
  const names = { ...repo, nested: 'lib', changes: null, unpushed: null }
  expect(lineAt(100, { names })).toMatch(/^row \| demo \u203a lib \(main\) \| ctx/)
})

test('only a GitHub remote gives the branch a page', () => {
  const page = 'https://github.com/me/my.app/tree/feature/a%23b'
  for (const remote of [
    'https://github.com/me/my.app.git',
    'https://github.com/me/my.app',
    'git@github.com:me/my.app.git',
    'ssh://git@github.com/me/my.app.git',
  ]) {
    expect(githubPage(remote, 'feature/a#b')).toBe(page)
  }
  for (const remote of [null, 'https://github.com.evil.example/me/app', 'git@gitlab.com:me/app.git']) {
    expect(githubPage(remote, 'main')).toBe(null)
  }
  expect(githubPage('https://github.com/me/app', null)).toBe(null)
})
