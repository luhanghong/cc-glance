import { expect, mock, test } from 'claude-code/testing'
import type { On } from 'claude-code'

import { isExtension, withRule, withoutRule } from '../hooks/label'

const EXTENSIONS = '/home/me/.vscode/extensions'
const STYLE = `${EXTENSIONS}/anthropic.claude-code-2.1.358-linux-x64/webview/newLook.css`
const OTHERS = [
  `${EXTENSIONS}/anthropic.claude-code-2.1.357-linux-x64/webview/newLook.css`,
  `${EXTENSIONS}/someone.else-2.1.358/webview/newLook.css`,
]
const CSS = '.mark{color:red}\n'

// Windows hands a hook the path with its drive and its own separators.
const plain = (path: string) => path.replace(/^[A-Za-z]:/, '').replaceAll('\\', '/')

/** A disk that holds only the style files of three extensions. */
function disk(on: On, files: Map<string, string>, touched: string[]) {
  mock.clock(on, { now: 0 })
  mock.env(on, { HOME: '/home/me', CLAUDE_CODE_ENTRYPOINT: 'claude-vscode' })
  mock.store(on)
  on('command.register', () => ({ value: { command: 'cc-glance' } }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('session.end', (_, e) => ({ sessionId: e.sessionId }))
  on('session.root', () => ({ value: '/work' }))
  on('session.cwd', () => ({ value: '/work' }))
  on('session.usage', () => ({
    value: { startedAt: 0, context: { window: 1 }, rateLimits: [] },
  }))
  on('session.version', () => ({
    value: { version: '2.1.358', base: '2.1.358', builtAt: '2026-01-01T00:00:00Z' },
  }))
  on('vcs.detect', () => null)
  on('ui.toast', () => ({ value: undefined }))
  const entry = { size: 0, mtimeMs: 0, isLink: false }
  on('fs.list', (_, e) => {
    touched.push(e.path)
    if (plain(e.path) !== EXTENSIONS) throw new Error('ENOENT')
    const names = new Set([...files.keys()].map(path => path.split('/')[5]!))
    return { value: [...names].map(name => ({ ...entry, name, kind: 'dir' as const })) }
  })
  on('fs.exists', (_, e) => ({ value: files.has(plain(e.path)) }))
  on('fs.read', (_, e) => {
    touched.push(e.path)
    return { value: files.get(plain(e.path))! }
  })
  on('fs.write', (_, e) => {
    files.set(plain(e.path), e.text)
    return { value: undefined }
  })
  on('fs.rename', (_, e) => {
    files.set(plain(e.to), files.get(plain(e.from))!)
    files.delete(plain(e.from))
    return { value: undefined }
  })
}

const start = { cwd: '/work', surface: 'vscode', isInteractive: true } as const
const ended = { sessionId: 's', resume: { id: 's' } } as const
const styles = () =>
  new Map(
    [STYLE, STYLE.replace('newLook', 'index'), ...OTHERS].map(path => [path, CSS]),
  )

test('the rule goes in once and comes out without a trace', () => {
  expect(withRule(withRule(CSS))).toBe(withRule(CSS))
  expect(withRule(CSS)).toContain('[aria-label="From the cc-glance plugin"]')
  expect(withoutRule(withRule(CSS) + '.later{}')).toBe(`${CSS}.later{}`)
  expect(withoutRule(CSS)).toBe(CSS)
  expect(isExtension('anthropic.claude-code-2.1.35', '2.1.3')).toBe(false)
})

test('no file is touched unless the setting is on', async ($, on) => {
  const touched: string[] = []
  disk(on, styles(), touched)
  await $.session.start(start)
  expect(touched).toEqual([])
})

test(
  'hiding the label edits only the running extension, and unloading undoes it',
  { options: { hide_label: true } },
  async ($, on) => {
    const files = styles()
    disk(on, files, [])
    await $.session.start(start)
    expect(files.get(STYLE)).toBe(withRule(CSS))
    expect(OTHERS.map(path => files.get(path))).toEqual([CSS, CSS])
    await $.session.end({ reason: 'other', ...ended })
    expect(files.get(STYLE)).toBe(withRule(CSS))
    await $.session.end({ reason: 'unload', ...ended })
    expect([...files]).toEqual([...styles()])
  },
)
