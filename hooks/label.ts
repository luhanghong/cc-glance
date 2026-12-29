import type { EngineInterface } from 'claude-code'

// VS Code names the plugin above what it draws, and has no setting for that. Who
// asks for it can have the name hidden, for this plugin alone, by a rule at the
// end of the Claude Code extension's style files. Nothing here runs unasked.
const START = '/* cc-glance: hide its own label */'
const END = '/* cc-glance: end */'
const GROUP = '[aria-label="From the cc-glance plugin"]'
// What follows the name has square top corners, which would cover the frame's.
const RULE =
  `${GROUP} [data-engine-mark]{display:none!important}\n` +
  `${GROUP}>[data-engine-mark]+*{border-radius:inherit!important}`
const BLOCK = `\n${START}\n${RULE}\n${END}\n`

/** The style files of the old and of the new look. */
const STYLES = ['index.css', 'newLook.css']
/** Where editors, on this machine or a remote one, keep their extensions. */
const EDITORS = [
  '.vscode',
  '.vscode-insiders',
  '.vscode-server',
  '.vscode-server-insiders',
  '.vscode-oss',
  '.cursor',
  '.cursor-server',
  '.windsurf',
  '.windsurf-server',
]
/** The store's list of the files that hold the rule. */
const FILES_KEY = 'label-files'

export function withoutRule(css: string): string {
  const start = css.indexOf(`\n${START}`)
  const end = css.indexOf(`${END}\n`, start)
  if (start < 0 || end < 0) return css
  return css.slice(0, start) + css.slice(end + END.length + 1)
}

export const withRule = (css: string) => withoutRule(css) + BLOCK

/** Whether a folder is the Claude Code extension of this very version. */
export function isExtension(folder: string, version: string): boolean {
  const name = `anthropic.claude-code-${version}`
  return folder === name || folder.startsWith(`${name}-`)
}

async function findStyles($: EngineInterface): Promise<string[]> {
  const home = (await $.env.get('HOME')) ?? (await $.env.get('USERPROFILE'))
  if (!home) return []
  const { base, version } = await $.session.version()
  const found = await Promise.all(
    EDITORS.map(async editor => {
      const extensions = `${home}/${editor}/extensions`
      const entries = await $.fs.list(extensions).catch(() => [])
      return entries
        .filter(({ name }) => isExtension(name, base ?? version))
        .flatMap(({ name }) => STYLES.map(file => `${extensions}/${name}/webview/${file}`))
    }),
  )
  return found.flat()
}

/** Rewrites a file in one step, if there is anything to change. */
async function rewrite(
  $: EngineInterface,
  path: string,
  edit: (css: string) => string,
): Promise<boolean> {
  const css = await $.fs.read(path)
  const edited = edit(css)
  if (edited === css) return false
  await $.fs.write(`${path}.cc-glance`, edited)
  await $.fs.rename(`${path}.cc-glance`, path)
  return true
}

/** Takes the rule out of every file it was put in. */
export async function showLabel($: EngineInterface): Promise<boolean> {
  const files = ((await $.store.get(FILES_KEY)) as string[] | undefined) ?? []
  if (files.length === 0) return false
  let hasChanged = false
  for (const path of files) {
    // An update of the extension removes its old folder, and the rule with it.
    if (await $.fs.exists(path)) {
      hasChanged = (await rewrite($, path, withoutRule)) || hasChanged
    }
  }
  await $.store.delete(FILES_KEY)
  return hasChanged
}

/** Puts the rule in place, again after an update of the extension. */
export async function hideLabel($: EngineInterface): Promise<boolean> {
  const files = await findStyles($)
  if (files.length === 0) throw new Error('the Claude Code extension was not found')
  // Noted first, so that a failure halfway can still be undone.
  await $.store.set(FILES_KEY, files)
  let hasChanged = false
  for (const path of files) {
    hasChanged = (await rewrite($, path, withRule)) || hasChanged
  }
  return hasChanged
}
