import type { PluginOptions } from 'claude-code'

/** The on and off settings, as plugin.json declares them, and their labels. */
export const TOGGLES = {
  project: 'Project',
  branch: 'Branch',
  unpushed: 'Unpushed commits',
  context: 'Context',
  five_hour: '5-hour limit',
  weekly: 'Weekly limit',
  resets: 'Reset times',
}

export type Toggle = keyof typeof TOGGLES
export const BAR_STYLES = {
  rings: 'Rings',
  segments: 'Segments',
  dots: 'Dots',
}

export type BarStyle = keyof typeof BAR_STYLES
export type Settings = Record<Toggle, boolean> & { bars: BarStyle; hide_label: boolean }

export function settingsFrom(options: PluginOptions): Settings {
  const toggles = Object.keys(TOGGLES).map(key => [key, options[key] !== false])
  return {
    ...(Object.fromEntries(toggles) as Record<Toggle, boolean>),
    bars:
      options.bars === 'segments' || options.bars === 'dots' ? options.bars : 'rings',
    // It edits files that are not the plugin's, so only a clear yes turns it on.
    hide_label: options.hide_label === true,
  }
}
