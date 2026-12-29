export type Repo = {
  project: string
  /**
   * Another repository the session works in now, such as a submodule. The branch
   * and the counts are then of that one.
   */
  nested: string | null
  /** The branch, or a short revision when none is checked out. */
  branch: string | null
  /** The branch's page on GitHub; null when the remote is not there. */
  page: string | null
  /** Changed files; null when they could not be counted. */
  changes: number | null
  /** Commits on no remote; null without a remote, or when not counted. */
  unpushed: number | null
}

/** One kind of content in the context, or a named item of one. */
export type ContextPart = { name: string; tokens: number }

export type Usage = {
  /** Whether a response has come back, which is what reports the limits. */
  hasAnswered: boolean
  model: string | null
  /** Tokens in the context; null when they are not known. */
  tokens: number | null
  /** What the context may grow to: the auto-compact window where one is set. */
  window: number
  /** Where auto-compact runs; null when it is off. */
  compactsAt: number | null
  limits: { kind: string; percentUsed: number; resetsAt?: string }[]
  cacheExpiresAt: number | null
  parts: (ContextPart & { id: string; kind: 'used' | 'buffer' | 'free' })[]
  memoryFiles: ContextPart[]
  agents: ContextPart[]
}

declare module 'claude-code' {
  interface PluginState {
    'cc-glance': {
      repo: Shaped<Repo | null>
      usage: Shaped<Usage | null>
      /** Moves once a minute, so that countdowns are drawn again. */
      minute: number
    }
  }
}
