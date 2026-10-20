export type Day = { date: string; tokens: number }
export type Fill = { percent: number; source: 'limit' | 'context' }

declare module 'claude-code' {
  interface PluginState {
    'x5-grechka-widget': { day: Day; product: string; fill: Fill | null }
  }
}
