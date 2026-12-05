/**
 * Примитивы состояния модов Claude Code поверх моста DSH.
 *
 * В Claude Code `atom`, `read`, `update` экспортируются из модуля 'claude-code',
 * а мост DSH (`@deepseek-ai/dsh-experimental-claude-code-mods`) их не экспортирует —
 * там состояние живёт в `$.state` (per-session, адрес `{ plugin, key }`).
 * Здесь те же самые семантики поверх `$.state`:
 * `read` отдаёт начальное значение атома, пока в него ничего не записали,
 * `update` пишет новое значение и возвращает его.
 */

import type { ModOn, ModsApi, StateRef } from 'file:///Users/viktorpobochniy/deepseek-harness/packages/experimental/claude-code-mods/src/types.ts'

/** `$`, который хук получает в мосте DSH: mods API вместо claude-code EngineInterface. */
export type EngineInterface = ModsApi

/** `register` мода: версия виджета принимает только `on` (options она не использует). */
export type Register = (on: ModOn) => void

export interface Atom<T> {
  readonly ref: StateRef
  readonly initial: T
}

export function atom<T>(ref: StateRef, initial: T): Atom<T> {
  return { ref, initial }
}

export async function read<T>($: EngineInterface, a: Atom<T>): Promise<T> {
  const { value } = await $.state.get(a.ref)

  return (value === undefined ? a.initial : value) as T
}

export async function update<T>($: EngineInterface, a: Atom<T>, fn: (current: T) => T): Promise<T> {
  const next = fn(await read($, a))
  await $.state.set(a.ref, next)

  return next
}