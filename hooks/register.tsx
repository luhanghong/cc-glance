import { atom, read, update } from 'claude-code'
import type {
  Elements,
  EngineInterface,
  Register,
  RenderNode,
  RenderSurface,
  SessionUsage,
  VcsWorkingCopy,
} from 'claude-code'

import type { ContextPart, Repo, Usage } from '../types'
import { hideLabel, showLabel } from './label'
import {
  count,
  duration,
  filledSteps,
  githubPage,
  lineFor,
  metersOf,
  shareOf,
  shortPath,
} from './model'
import type { Level, Meter } from './model'
import { BAR_STYLES, TOGGLES, settingsFrom } from './settings'
import type { BarStyle, Settings, Toggle } from './settings'

const SETTINGS_PANE = 'cc-glance'
const CONTEXT_PANE = 'cc-glance-context'
const LIMITS_PANE = 'cc-glance-limits'
const repoAtom = atom({ plugin: 'cc-glance', key: 'repo' } as const, null, {
  shape: 'repo-4',
})
const usageAtom = atom({ plugin: 'cc-glance', key: 'usage' } as const, null, {
  shape: 'usage-3',
})
const minuteAtom = atom({ plugin: 'cc-glance', key: 'minute' } as const, 0)

// Claude's orange marks usage, as in Claude Code's own context ring.
const COLORS: Record<Level, 'claude' | 'warning' | 'error'> = {
  normal: 'claude',
  warning: 'warning',
  critical: 'error',
}

// The hues of Claude Code's own context view, which it derives from its orange.
const PART_COLORS: Record<string, `#${string}`> = {
  system_prompt: '#e7c365',
  system_tools: '#936fd3',
  mcp_tools: '#229992',
  mcp_instructions: '#8fd9c3',
  custom_agents: '#a47d59',
  memory_files: '#80b758',
  skills: '#eb79ab',
  messages: '#65aaec',
}
const OTHER_PART_COLOR = '#8c8c8c'

const nameOf = (path: string) => path.split(/[\\/]/).filter(Boolean).pop() ?? path

async function readRepo($: EngineInterface): Promise<Repo> {
  // The project is where the session belongs. The working directory follows every
  // `cd` of a shell command, and matters only once it is in another repository.
  const [root, cwd] = await Promise.all([$.session.root(), $.session.cwd()])
  // Null outside a repository, or where the files are on another machine.
  const detect = (path: string) => $.vcs.detect({ path }).catch(() => null)
  const own = await detect(root)
  const current = (cwd === root ? null : await detect(cwd)) ?? own

  const homeOf = (copy: VcsWorkingCopy) => copy.mainRoot ?? copy.root
  // A worktree is the same project on another branch.
  const isNested = current !== null && (!own || homeOf(current) !== homeOf(own))
  // The engine answers only for the repository the session trusts.
  const status =
    current &&
    (await $.vcs
      .status({ path: current.root, vcs: current.vcs })
      .catch(() => null))
  return {
    project: nameOf(own ? homeOf(own) : root),
    nested: isNested ? nameOf(homeOf(current)) : null,
    branch: current?.branch ?? current?.revision?.slice(0, 7) ?? null,
    page: githubPage(current?.remote ?? null, current?.branch ?? current?.revision ?? null),
    changes: status?.changes?.length ?? null,
    // Without a remote every commit would count.
    unpushed: current?.remote == null ? null : (status?.unpublished ?? null),
  }
}

async function refreshRepo($: EngineInterface) {
  const repo = await readRepo($)
  const old = await read($, repoAtom)
  if (JSON.stringify(old) !== JSON.stringify(repo)) {
    await update($, repoAtom, () => repo)
  }
}

type Measured = Pick<SessionUsage, 'context' | 'rateLimits' | 'promptCache'>

async function saveUsage($: EngineInterface, measured: Measured) {
  // The plain figures count against the model's own window. The summary knows the
  // smaller auto-compact window; it is estimated locally, without a request.
  const breakdown = await $.session
    .usage({ breakdown: 'summary' })
    .then(({ context }) => context.breakdown)
    .catch(() => undefined)
  const root = await $.session.root()
  const usage: Usage = {
    // A resumed session knows its tokens at once, but its limits only after an
    // answer. The prompt cache is absent until then.
    hasAnswered: measured.promptCache !== undefined,
    model: breakdown?.model ?? null,
    tokens: breakdown?.totalTokens ?? measured.context.tokens ?? null,
    window: breakdown?.rawMaxTokens ?? measured.context.window,
    compactsAt: breakdown?.autoCompactThreshold ?? null,
    limits: measured.rateLimits,
    cacheExpiresAt: measured.promptCache?.expiresAt ?? null,
    parts: (breakdown?.categories ?? []).flatMap(({ id, name, tokens, kind }) =>
      kind === 'deferred' || tokens === 0 ? [] : [{ id: id ?? name, name, tokens, kind }],
    ),
    memoryFiles: (breakdown?.memoryFiles ?? []).map(({ path, tokens }) => ({
      name: shortPath(path, root),
      tokens,
    })),
    agents: (breakdown?.agents ?? []).map(({ agentType, tokens }) => ({
      name: agentType,
      tokens,
    })),
  }
  await update($, usageAtom, () => usage)
}

// Claude Code opens its own context view only from its own controls, so ours is a
// pane of the same figures.
const PANES = {
  [SETTINGS_PANE]: 'cc-glance settings',
  [CONTEXT_PANE]: 'Context usage',
  [LIMITS_PANE]: 'Plan limits',
}
type Pane = keyof typeof PANES

/** Opens a pane in place of any other of ours, so that no tabs pile up. */
async function openPane($: EngineInterface, id: Pane) {
  await $.ui.open({ id, title: PANES[id] })
  const others = (await $.ui.panes()).filter(pane => pane.id !== id)
  await Promise.all(others.map(pane => $.ui.close({ id: pane.id })))
  if (id === CONTEXT_PANE) await saveUsage($, await $.session.usage())
}

/** What opened a pane closes it too. */
async function togglePane($: EngineInterface, id: Pane) {
  const isShown = (await $.ui.panes()).some(pane => pane.id === id && pane.isShown)
  await (isShown ? $.ui.close({ id }) : openPane($, id))
}

/** Saves a setting where /config does. The plugin reloads with the new value. */
async function change($: EngineInterface, key: keyof Settings, value: string | boolean) {
  const { deny } = await $.config
    .set({ key: `cc-glance.${key}`, value })
    .catch(() => configure($, key, value))
    .catch((error: unknown) => ({ deny: String(error) }))
  if (deny !== undefined) $.ui.toast(`Setting not changed: ${deny}`)
}

// Outside the terminal, /config has no rows for plugins until they are reloaded
// once (Claude Code 2.1.358). The command line writes the same setting.
async function configure(
  $: EngineInterface,
  key: keyof Settings,
  value: string | boolean,
): Promise<{ deny?: string }> {
  const plugins = (await $.settings.read({ key: 'enabledPlugins' })) ?? {}
  const id = Object.entries(plugins).find(
    ([name, isEnabled]) => name.startsWith('cc-glance@') && isEnabled,
  )?.[0]
  if (id === undefined) return { deny: 'reload the plugins, then try again.' }
  const claude = (await $.env.get('CLAUDE_CODE_EXECPATH')) ?? 'claude'
  const { exitCode, stdout, stderr } = await $.process.run(
    [claude, 'plugin', 'configure', id, '--values-stdin'],
    { stdin: JSON.stringify({ [key]: String(value) }) },
  )
  return exitCode === 0 ? {} : { deny: (stderr || stdout).trim() }
}

/** Hides or shows the plugin's name in VS Code, as the setting says. */
async function applyLabel($: EngineInterface, isHidden: boolean) {
  try {
    if (isHidden && (await $.env.get('CLAUDE_CODE_ENTRYPOINT')) !== 'claude-vscode') return
    if (await (isHidden ? hideLabel($) : showLabel($))) {
      $.ui.toast(`Label ${isHidden ? 'hidden' : 'shown'} once you reload the window.`)
    }
  } catch (error) {
    $.ui.toast(`Label not changed: ${error instanceof Error ? error.message : error}`)
  }
}

const clockTime = (ms: number, now: number) =>
  new Date(ms).toLocaleString('en-US', {
    ...(ms - now >= 12 * 3_600_000 && { weekday: 'short' }),
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  })

export const register: Register = (on, options) => {
  const settings = settingsFrom(options)

  on('session.start', async ($, e, next) => {
    const started = await next(e)
    await $.command.register({
      name: 'cc-glance',
      description: 'Choose what cc-glance shows above the prompt',
    })
    $.clock.every(60_000, () => {
      void update($, minuteAtom, n => n + 1)
      void refreshRepo($)
    })
    await saveUsage($, await $.session.usage())
    await refreshRepo($)
    await applyLabel($, settings.hide_label)
    return started
  })

  // Raised with this reason only when the plugin is turned off or uninstalled.
  on('session.end', async ($, e, next) => {
    if (e.reason === 'unload') await applyLabel($, false)
    return next(e)
  })

  on('session.measure', async ($, e, next) => {
    await saveUsage($, e)
    return next(e)
  })

  on('turn.complete', async ($, e, next) => {
    const done = await next(e)
    // Not awaited: a slow git must not hold the answer back.
    void refreshRepo($)
    return done
  })

  on('command.run', { command: 'cc-glance' }, async $ => {
    await openPane($, SETTINGS_PANE)
    return { text: 'cc-glance settings opened.' }
  })

  on('ui.render', { component: 'AbovePrompt' }, async ($, e, next) => {
    if (e.props.hasSurvey) return next(e)

    const ui = $.ui.resolve(e)
    const { Box, Button, Link, Text } = ui
    await read($, minuteAtom)
    const now = await $.clock.now()
    const meters = metersOf(await read($, usageAtom), now)
    const hasRings = settings.bars === 'rings'
    const isTerminal = e.surface === 'terminal'
    // A surface that has not measured itself yet says 0.
    const columns = e.props.bodyColumns || e.viewport?.columns || 80
    const room = {
      // Off the terminal the font is proportional, so widths are estimates.
      columns: isTerminal ? columns : columns - 1,
      bar: !hasRings ? BAR_CELLS : isTerminal ? 1 : RING_CELLS,
      // The sign may be drawn wide, and an outline takes three cells more.
      gear: isTerminal ? 2 : 5,
    }
    const repo = await read($, repoAtom)
    const line = lineFor(room, settings, { repo, meters, now })

    if (line.names === null && line.items.length === 0) return next(e)

    const separator = <Text color="promptBorder">|</Text>
    const isRow = line.layout === 'row'
    const isWrapped = line.layout === 'wrapped'
    const names = line.names !== null && (
      <Text dimColor wrap={isRow ? 'truncate-end' : 'wrap'}>
        {line.names.before}
        {/* A terminal without links would print the whole address. */}
        {repo?.page && line.names.branch && !isTerminal ? (
          <Link href={repo.page}>{line.names.branch}</Link>
        ) : (
          line.names.branch
        )}
        {line.names.after}
      </Text>
    )
    const items = line.items.map(({ meter, value, tail }) => {
      const isNormal = meter.level === 'normal'
      return (
        <Box
          flexWrap={isWrapped ? 'wrap' : 'nowrap'}
          flexShrink={isWrapped ? 1 : 0}
          alignItems="center"
          columnGap={1}
        >
          <Button
            key={`open-${meter.key}`}
            plain
            dimColor
            label={meter.label}
            onPress={() =>
              togglePane($, meter.key === 'context' ? CONTEXT_PANE : LIMITS_PANE)
            }
          />
          {bar(meter, settings.bars, e.surface, ui)}
          {[value, tail].filter(Boolean).map(words => (
            <Text
              tabular
              dimColor={isNormal}
              color={isNormal ? undefined : COLORS[meter.level]}
            >
              {words}
            </Text>
          ))}
        </Box>
      )
    })
    const gear = (
      <Button
        key="open-settings"
        // An outline, not the underline VS Code gives a plain button. The terminal
        // would put brackets around it instead.
        {...(isTerminal && { plain: true as const })}
        dimColor
        label={'\u2699'}
        onPress={() => togglePane($, SETTINGS_PANE)}
      />
    )
    // VS Code names the plugin beside what is plainly one row, and above anything
    // else: a picture, a second row, or a Box with justifyContent. Set though it is
    // the default, that keeps the name above in every style and at every width.
    const inRow = (parts: RenderNode[]) => (
      <Box
        flexWrap="nowrap"
        alignItems="center"
        justifyContent="flex-start"
        columnGap={1}
      >
        {parts.map((part, i) => [i > 0 && separator, part])}
      </Box>
    )
    // Where rows break is up to the surface, so a separator could end up alone.
    const wrapped = (parts: RenderNode[]) => (
      <Box
        flexWrap="wrap"
        alignItems="center"
        justifyContent="flex-start"
        columnGap={2}
      >
        {parts}
      </Box>
    )

    if (isRow) return inRow([...(names ? [names] : []), ...items, gear])
    if (!names) return wrapped([...items, gear])
    return (
      <Box flexDirection="column">
        <Box
          flexWrap="nowrap"
          alignItems="center"
          justifyContent="space-between"
          columnGap={2}
        >
          {names}
          {gear}
        </Box>
        {items.length > 0 && (isWrapped ? wrapped(items) : inRow(items))}
      </Box>
    )
  })

  on('ui.render', { component: 'Pane', requestId: SETTINGS_PANE }, async ($, e) => {
    const { Box, Button, Select, Text } = $.ui.resolve(e)
    const row = (label: string, isDim: boolean, control: RenderNode) => (
      <Box flexWrap="nowrap" alignItems="center" justifyContent="space-between">
        <Text dimColor={isDim}>{label}</Text>
        {control}
      </Box>
    )
    const toggle = (key: Toggle | 'hide_label', label: string) =>
      row(
        label,
        !settings[key],
        <Button
          key={key}
          label={settings[key] ? 'On' : 'Off'}
          dimColor={!settings[key]}
          onPress={() => change($, key, !settings[key])}
        />,
      )
    const named = (key: Toggle) => toggle(key, TOGGLES[key])
    const section = (title: string, ...rows: RenderNode[]) => (
      <Box flexDirection="column" width={SECTION_CELLS} flexShrink={0}>
        <Text bold>{title}</Text>
        {rows}
      </Box>
    )
    // Side by side where there is room, else one below the other.
    return (
      <Box flexWrap="wrap" columnGap={4} rowGap={1}>
        {section('Repository', ...(['project', 'branch', 'unpushed'] as const).map(named))}
        {section(
          'Usage',
          ...(['context', 'five_hour', 'weekly', 'resets'] as const).map(named),
          row(
            'Style',
            false,
            // Off the terminal a Select takes all the room it is given.
            <Box width={SELECT_CELLS} flexShrink={0}>
              <Select
                key="bars"
                value={settings.bars}
                options={Object.entries(BAR_STYLES).map(([value, label]) => ({
                  value,
                  label,
                }))}
                onSelect={value => change($, 'bars', value)}
              />
            </Box>,
          ),
        )}
        {e.surface === 'vscode' &&
          section(
            'VS Code',
            // Above its control, so that it is read before the press.
            <Text dimColor>
              Edits the installed Claude Code extension. Reload the window after a change.
            </Text>,
            toggle('hide_label', 'Hide plugin label'),
          )}
      </Box>
    )
  })

  on('ui.render', { component: 'Pane', requestId: LIMITS_PANE }, async ($, e) => {
    const ui = $.ui.resolve(e)
    const { Box, Text } = ui
    await read($, minuteAtom)
    const now = await $.clock.now()
    const limits = metersOf(await read($, usageAtom), now).filter(m => m.key !== 'context')
    if (limits.length === 0) {
      return <Text dimColor>This session reports no plan limits.</Text>
    }

    const facts = ({ pace, resetsAt }: Meter) =>
      [
        resetsAt !== null &&
          `resets ${clockTime(resetsAt, now)} (in ${duration(resetsAt - now)})`,
        pace !== null && `pace ${pace.toFixed(1)}x`,
      ]
        .filter(Boolean)
        .join(', ')
    // The facts then wrap below the figure, and the limits need a blank between.
    const isNarrow = e.props.bodyColumns > 0 && e.props.bodyColumns < 76
    return (
      <Box flexDirection="column">
        {limits.map((meter, i) => (
          <Box
            flexWrap="wrap"
            alignItems="center"
            columnGap={1}
            marginTop={isNarrow && i > 0 ? 1 : 0}
          >
            <Box width={14} flexShrink={0}>
              <Text dimColor>{meter.title}</Text>
            </Box>
            {bar(meter, settings.bars, e.surface, ui)}
            <Text
              tabular
              color={meter.level === 'normal' ? undefined : COLORS[meter.level]}
            >
              {meter.percent === null
                ? 'no current figure'
                : [`${meter.percent}%`, meter.note].filter(Boolean).join(', ')}
            </Text>
            {facts(meter) && (
              <Text tabular dimColor>
                {facts(meter)}
              </Text>
            )}
          </Box>
        ))}
        <Box marginTop={1}>
          <Text dimColor>
            At pace 1x a limit is used up exactly when it resets. /usage has the limits of
            single models.
          </Text>
        </Box>
      </Box>
    )
  })

  on('ui.render', { component: 'Pane', requestId: CONTEXT_PANE }, async ($, e) => {
    const { Box, Text } = $.ui.resolve(e)
    await read($, minuteAtom)
    const usage = await read($, usageAtom)
    if (!usage || usage.parts.length === 0) {
      return <Text dimColor>No context figures yet.</Text>
    }

    const { window, parts } = usage
    const cacheLeft = (usage.cacheExpiresAt ?? 0) - (await $.clock.now())
    const isTerminal = e.surface === 'terminal'
    const colorOf = (id: string) => PART_COLORS[id] ?? OTHER_PART_COLOR
    const filled = [
      ...parts.filter(part => part.kind === 'used'),
      ...parts.filter(part => part.kind === 'buffer'),
    ]
    const cell = (words: string, width: number) => (
      <Box width={width} flexShrink={0} justifyContent="flex-end">
        <Text tabular dimColor>
          {words}
        </Text>
      </Box>
    )
    const row = (part: ContextPart, swatch?: `#${string}`) => (
      <Box flexWrap="nowrap" alignItems="center" columnGap={1}>
        <Box
          width={1}
          height={isTerminal ? 1 : 0.5}
          flexShrink={0}
          backgroundColor={swatch}
        />
        <Box flexGrow={1} flexShrink={1}>
          <Text wrap="truncate-end">{part.name}</Text>
        </Box>
        {cell(count(part.tokens), 7)}
        {cell(shareOf(part.tokens, window), 7)}
      </Box>
    )
    const list = (title: string, items: ContextPart[]) => {
      const largest = [...items].sort((a, b) => b.tokens - a.tokens)
      const rest = largest.length - LIST_LENGTH
      return (
        items.length > 0 && (
          <Box flexDirection="column" marginTop={1}>
            <Text dimColor>{title}</Text>
            {largest.slice(0, LIST_LENGTH).map(item => row(item))}
            {rest > 0 && <Text dimColor>{`${rest} more`}</Text>}
          </Box>
        )
      )
    }

    return (
      <Box flexDirection="column" width={Math.min(e.props.bodyColumns || 60, 60)}>
        <Box flexWrap="nowrap" justifyContent="space-between" columnGap={2}>
          <Text wrap="truncate-end">{usage.model ?? 'Context'}</Text>
          <Text tabular>
            {`${count(usage.tokens ?? 0)} of ${count(window)} tokens (${Math.round(((usage.tokens ?? 0) / window) * 100)}%)`}
          </Text>
        </Box>
        <Box
          width="100%"
          height={isTerminal ? 1 : 0.4}
          marginY={isTerminal ? 1 : 0.4}
          flexWrap="nowrap"
          backgroundColor="promptBorder"
        >
          {filled.map(({ id, tokens }) => (
            <Box
              width={`${Math.max(1, Math.round((tokens / window) * 100))}%`}
              height="100%"
              backgroundColor={colorOf(id)}
            />
          ))}
        </Box>
        {[...filled, ...parts.filter(part => part.kind === 'free')].map(part =>
          row(part, part.kind === 'free' ? undefined : colorOf(part.id)),
        )}
        {list('Memory files', usage.memoryFiles)}
        {list('Custom agents', usage.agents)}
        <Box flexDirection="column" marginTop={1}>
          <Text dimColor>
            {usage.compactsAt === null
              ? 'Auto-compact is off.'
              : `Auto-compacts at ${count(usage.compactsAt)} tokens.`}
          </Text>
          <Text dimColor>
            {cacheLeft > 0
              ? `The prompt cache expires in ${duration(cacheLeft)}.`
              : 'The prompt cache is cold.'}
          </Text>
        </Box>
      </Box>
    )
  })
}

/** The width of a group in the settings pane. */
const SECTION_CELLS = 25
const SELECT_CELLS = 14

/** How many memory files or agents the context view lists. */
const LIST_LENGTH = 5

// Segments and dots are equally long. Off the terminal characters differ in
// width: twelve bullets are as long as five rectangles. Characters the chat font
// lacks, such as braille, come from a font we do not choose and leave gaps.
const BAR_CELLS = 10
const RING_CELLS = 3

function charsOn(surface: RenderSurface, style: 'segments' | 'dots') {
  if (surface === 'terminal') {
    return style === 'dots'
      ? { full: '\u2022', empty: '\u2022', length: BAR_CELLS }
      : { full: '=', empty: '-', length: BAR_CELLS }
  }
  return style === 'dots'
    ? { full: '\u2022', empty: '\u2022', length: 12 }
    : { full: '\u25ac', empty: '\u25ac', length: 5 }
}

function bar(
  meter: Meter,
  style: BarStyle,
  surface: RenderSurface,
  { Text, Svg }: Pick<Elements['vscode'], 'Text'> & Partial<Pick<Elements['vscode'], 'Svg'>>,
) {
  if (style === 'rings') {
    // The terminal draws no Svg, though its table may still hand one out.
    if (surface === 'terminal' || !Svg) {
      const quarters = '\u25cb\u25d4\u25d1\u25d5\u25cf'
      return (
        <Text color={COLORS[meter.level]}>{quarters.charAt(filledSteps(meter, 4))}</Text>
      )
    }
    return <Svg source={ringOf(meter)} alt={meter.title} width={16} height={16} />
  }
  const { full, empty, length } = charsOn(surface, style)
  const filled = filledSteps(meter, length)
  return (
    <Text wrap="clip">
      {filled > 0 && <Text color={COLORS[meter.level]}>{full.repeat(filled)}</Text>}
      {filled < length && (
        <Text color="promptBorder">{empty.repeat(length - filled)}</Text>
      )}
    </Text>
  )
}

// A picture cannot read the theme, so these stand out on light and dark alike.
const RING_COLORS: Record<Level, string> = {
  normal: '#d97757',
  warning: '#d4a017',
  critical: '#e5343d',
}

// Drawn like Claude Code's own context ring: the exact share, clockwise from the
// top, and never less than a visible sliver once anything is used.
function ringOf({ percent, level }: Meter): string {
  const share = percent ? Math.min(100, Math.max(6, percent)) : 0
  const circle = (color: string, attributes: string) =>
    `<circle cx="8" cy="8" r="6" fill="none" stroke="${color}" stroke-width="1.75" ${attributes}/>`
  const track = circle('#808080', 'stroke-opacity="0.28"')
  const used = circle(
    RING_COLORS[level],
    `pathLength="100" stroke-dasharray="${share} 100" transform="rotate(-90 8 8)"`,
  )
  return `<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 16 16">${track}${share > 0 ? used : ''}</svg>`
}
