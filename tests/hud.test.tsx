import { expect, mock, test } from 'claude-code/testing'
import type { On, SessionContextBreakdown } from 'claude-code'

const NOW = Date.parse('2026-01-15T12:00:00Z')
const LIMITS = [
  { kind: 'five_hour', percentUsed: 60, resetsAt: '2026-01-15T15:00:00Z' },
  { kind: 'seven_day', percentUsed: 41, resetsAt: '2026-01-19T00:00:00Z' },
]
const USAGE = {
  startedAt: NOW,
  // The engine's own percentage is of the model's window, not the smaller one.
  context: { window: 1_000_000, tokens: 238_000, percent: 24 },
  rateLimits: LIMITS,
}
const BREAKDOWN = {
  model: 'claude-opus-5-6',
  totalTokens: 238_000,
  rawMaxTokens: 700_000,
  autoCompactThreshold: 667_000,
  isAutoCompactEnabled: true,
  categories: [
    { id: 'autocompact_buffer', name: 'Autocompact buffer', tokens: 33_000, kind: 'buffer' },
    { id: 'mcp_tools_deferred', name: 'MCP tools (deferred)', tokens: 9_000, kind: 'deferred' },
    { id: 'messages', name: 'Messages', tokens: 236_700, kind: 'used' },
    { id: 'memory_files', name: 'Memory files', tokens: 1_300, kind: 'used' },
    { id: 'free_space', name: 'Free space', tokens: 429_000, kind: 'free' },
  ],
  memoryFiles: [{ path: '/work/demo/src/AGENTS.md', type: 'Project', tokens: 1_300 }],
  agents: [],
} as unknown as SessionContextBreakdown
const SCROLL = { offset: 0, bodyRows: 12 }
const SURFACES = ['terminal', 'desktop', 'vscode', 'mobile'] as const

/** `panes` holds the ids of the open panes, the shown one last. */
function engine(on: On, panes: string[] = [], cwd = '/work/demo/docs', usage = USAGE) {
  mock.clock(on, { now: NOW })
  mock.store(on)
  on('command.register', () => ({ value: { command: 'cc-glance' } }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('session.root', () => ({ value: '/work/demo/src' }))
  on('session.cwd', () => ({ value: cwd }))
  on('session.usage', (_, e) => ({
    value:
      e.breakdown === 'summary'
        ? { ...usage, context: { ...usage.context, breakdown: BREAKDOWN } }
        : usage,
  }))
  on('vcs.detect', (_, e) => {
    // Cut from the path as it came: Windows spells it with a drive and backslashes.
    const root = /^.*?demo(?:[\\/]vendor[\\/]other)?/.exec(e.path)![0]
    const isOther = root.endsWith('other')
    return {
      vcs: 'git',
      root,
      mainRoot: null,
      revision: '0123456789',
      branch: isOther ? 'topic' : 'main',
      defaultBranch: 'main',
      remote: `https://github.com/me/${isOther ? 'other' : 'demo'}.git`,
    }
  })
  on('vcs.status', (_, e) =>
    e.path.endsWith('demo')
      ? { changes: [{ path: 'a.ts', state: 'modified' }], unpublished: 2 }
      : { unknown: 'not trusted' },
  )
  on('ui.open', (_, e) => {
    panes.splice(0, panes.length, ...panes.filter(id => id !== e.id), e.id)
    return { value: { isPlaced: true } }
  })
  on('ui.close', (_, e) => {
    panes.splice(0, panes.length, ...panes.filter(id => id !== e.id))
    return { value: undefined }
  })
  on('ui.panes', () => ({
    value: panes.map((id, i) => ({
      id,
      title: id,
      isShown: i === panes.length - 1,
      isFocused: false,
      isPlaced: true,
    })),
  }))
}

const band = (bodyColumns: number) => ({
  plugin: 'cc-glance',
  component: 'AbovePrompt' as const,
  requestId: 'above-prompt',
  props: {
    hasSurvey: false,
    isCollapsed: false,
    isWorking: false,
    maxRows: 12,
    bodyColumns,
    scroll: SCROLL,
    view: {},
  },
})

const pane = {
  plugin: 'cc-glance',
  component: 'Pane' as const,
  requestId: 'cc-glance',
  props: {
    title: 'cc-glance',
    isFocused: false,
    bodyColumns: 60,
    placement: 'inline' as const,
    scroll: SCROLL,
    view: {},
  },
}

test('the line draws on every surface and each part toggles its own pane', async ($, on) => {
  const panes: string[] = []
  engine(on, panes)
  await $.session.start({ cwd: '/', surface: 'vscode', isInteractive: true })

  for (const surface of SURFACES) {
    const ui = await $.ui.mount({ ...band(140), surface })
    // The text of a link starts with its address.
    const page = surface === 'terminal' ? '' : 'https://github.com/me/demo/tree/main'
    const names = await ui.find({ type: 'Text', text: /^demo/ })
    expect(names?.text).toBe(`demo (${page}main* \u21912)`)
    for (const text of [/^34%$/, /^60%$/, /^out in 1h20m$/, /^41%$/]) {
      expect(await ui.find({ type: 'Text', text })).toBeDefined()
    }
    const press = async (key: string) => {
      await ui.press({ key: `open-${key}` })
      return [...panes]
    }
    expect(await press('context')).toEqual(['cc-glance-context'])
    expect(await press('context')).toEqual([])
    // Another part takes the place of what is open; both limits share a pane.
    expect(await press('settings')).toEqual(['cc-glance'])
    expect(await press('five_hour')).toEqual(['cc-glance-limits'])
    expect(await press('weekly')).toEqual([])
    await ui.unmount()
  }
})

test('a resumed session keeps the limits in place until its first answer', async ($, on) => {
  engine(on, [], undefined, { ...USAGE, rateLimits: [] })
  await $.session.start({ cwd: '/', surface: 'vscode', isInteractive: true })
  const ui = await $.ui.mount({ ...band(140), surface: 'vscode' })
  expect(await ui.find({ type: 'Text', text: /^34%$/ })).toBeDefined()
  for (const key of ['open-five_hour', 'open-weekly']) {
    expect(await ui.find({ key })).toBeDefined()
  }
  await ui.unmount()
})

for (const bars of ['rings', 'segments', 'dots']) {
  test(`VS Code names the plugin above ${bars} at any width`, { options: { bars } }, async ($, on) => {
    engine(on)
    await $.session.start({ cwd: '/', surface: 'vscode', isInteractive: true })
    for (const columns of [140, 60, 20]) {
      const ui = await $.ui.mount({ ...band(columns), surface: 'vscode' })
      const [line] = await ui.findAll({ type: 'Box' })
      const { justifyContent, flexDirection } = line?.props ?? {}
      // Without either, the name moves to the end of a line that fits beside it.
      expect(justifyContent ?? flexDirection).toBeDefined()
      // VS Code underlines a plain button: right for the labels, not for the gear.
      const gear = await ui.find({ type: 'Button', key: 'open-settings' })
      expect(gear?.props?.plain).toBe(undefined)
      await ui.unmount()
    }
  })
}

test('every part stays at any width, on every surface', async ($, on) => {
  engine(on)
  await $.session.start({ cwd: '/', surface: 'vscode', isInteractive: true })
  for (const surface of SURFACES) {
    const drawn = async (columns: number) => {
      const ui = await $.ui.mount({ ...band(columns), surface })
      const texts = (await ui.findAll({ type: 'Text' })).map(text => text.text)
      const labels = (await ui.findAll({ type: 'Button' })).map(button => button.text)
      await ui.unmount()
      return [...texts.filter(text => text !== '|'), ...labels].sort()
    }
    const full = await drawn(140)
    for (const columns of [60, 40, 20]) expect(await drawn(columns)).toEqual(full)
  }
})

test('rings show the exact share on every surface', async ($, on) => {
  engine(on)
  await $.session.start({ cwd: '/', surface: 'vscode', isInteractive: true })
  for (const surface of SURFACES) {
    const ui = await $.ui.mount({ ...band(140), surface })
    if (surface === 'terminal') {
      expect(await ui.find({ type: 'Text', text: /^\u25d1$/ })).toBeDefined()
    } else {
      const shares = (await ui.findAll({ type: 'Svg' })).map(
        ring => /dasharray="(\d+) 100"/.exec(String(ring.props?.source))?.[1],
      )
      expect(shares).toEqual(['34', '60', '41'])
    }
    await ui.unmount()
  }
})

test('the settings pane changes the settings', async ($, on) => {
  engine(on)
  const changes: unknown[] = []
  on('config.set', (_, e) => {
    changes.push([e.key, e.value])
    return { value: e.value }
  })
  for (const surface of SURFACES) {
    const ui = await $.ui.mount({ ...pane, surface })
    await ui.press({ key: 'context' })
    await ui.select({ key: 'bars', value: 'dots' })
    await ui.unmount()
  }
  expect(changes).toEqual(
    SURFACES.flatMap(() => [
      ['cc-glance.context', false],
      ['cc-glance.bars', 'dots'],
    ]),
  )
})

test('a setting is saved by the command line when /config has no row for it', async ($, on) => {
  engine(on)
  const runs: unknown[] = []
  on('config.set', () => {
    throw new Error('no /config row with key cc-glance.context')
  })
  on('settings.read', () => ({
    value: { enabledPlugins: { 'other@cc-glance': true, 'cc-glance@market': true } },
  }))
  on('env.get', () => ({ value: '/bin/claude' }))
  on('process.run', (_, e) => {
    runs.push([e.argv, e.init?.stdin])
    const whole = { isStdoutTruncated: false, isStderrTruncated: false }
    return { value: { exitCode: 0, stdout: '', stderr: '', ...whole } }
  })
  const ui = await $.ui.mount({ ...pane, surface: 'vscode' })
  await ui.press({ key: 'context' })
  await ui.unmount()
  expect(runs).toEqual([
    [
      ['/bin/claude', 'plugin', 'configure', 'cc-glance@market', '--values-stdin'],
      '{"context":"false"}',
    ],
  ])
})

test('the limits draw on every surface', async ($, on) => {
  engine(on)
  await $.session.start({ cwd: '/', surface: 'vscode', isInteractive: true })
  for (const surface of SURFACES) {
    const ui = await $.ui.mount({ ...pane, requestId: 'cc-glance-limits', surface })
    const words = (await ui.findAll({ type: 'Text' })).map(text => text.text).join(' | ')
    expect(words).toMatch(/60%, out in 1h20m \| resets \d\d:\d\d \(in 3h\), pace 1\.5x/)
    await ui.unmount()
  }
})

test('the context view lists what fills the window', async ($, on) => {
  engine(on)
  await $.session.start({ cwd: '/', surface: 'vscode', isInteractive: true })
  for (const surface of SURFACES) {
    const ui = await $.ui.mount({ ...pane, requestId: 'cc-glance-context', surface })
    const words = (await ui.findAll({ type: 'Text' })).map(text => text.text)
    expect(words.slice(0, 2)).toEqual(['claude-opus-5-6', '238k of 700k tokens (34%)'])
    // Deferred tools take no room; the reserve and the free space come last.
    expect(words.slice(2, 14)).toEqual([
      ...['Messages', '237k', '33.8%'],
      ...['Memory files', '1.3k', '0.2%'],
      ...['Autocompact buffer', '33k', '4.7%'],
      ...['Free space', '429k', '61.3%'],
    ])
    expect(words).toContain('AGENTS.md')
    expect(words.at(-2)).toBe('Auto-compacts at 667k tokens.')
    await ui.unmount()
  }
})

test('a shell command in another repository shows both', async ($, on) => {
  engine(on, [], '/work/demo/vendor/other/src')
  await $.session.start({ cwd: '/', surface: 'vscode', isInteractive: true })
  const ui = await $.ui.mount({ ...band(140), surface: 'vscode' })
  const names = await ui.find({ type: 'Text', text: /^demo/ })
  expect(names?.text).toBe(
    'demo \u203a other (https://github.com/me/other/tree/topictopic)',
  )
  await ui.unmount()
})
