import { expect, mock, test } from 'claude-code/testing'

import { plural } from './card'

const BAND = {
  component: 'AbovePrompt',
  props: { hasSurvey: false, isWorking: false, maxRows: 20, bodyColumns: 120, scroll: { offset: 0, bodyRows: 20 }, view: {} },
} as const

test('ru plurals', () => {
  const forms: [string, string, string] = ['пачка', 'пачки', 'пачек']
  expect([1, 2, 5, 11, 12, 21, 22, 25, 111].map(n => plural(n, forms))).toEqual([
    'пачка', 'пачки', 'пачек', 'пачек', 'пачек', 'пачка', 'пачки', 'пачек', 'пачек',
  ])
})

test('tokens become buckwheat, empty limit offers restock', async ($, on) => {
  mock.clock(on)
  mock.store(on)
  on('turn.complete', () => ({ text: '' }))
  on('session.measure', (_, e) => ({ changed: e.changed }))

  await $.turn.complete({
    turnId: 't1',
    answer: 'ok',
    durationMs: 1000,
    reason: 'answer',
    isAborted: false,
    usage: { model: 'claude-opus-5-5', input_tokens: 2000, output_tokens: 1450, cache_creation_input_tokens: 29000, cache_read_input_tokens: 999999 },
  })
  await $.session.measure({
    context: { window: 200000, percent: 12 },
    rateLimits: [{ kind: 'five_hour', percentUsed: 100 }],
    changed: ['rateLimits'],
  })

  const term = await $.ui.mount({ plugin: 'x5-grechka-widget', surface: 'terminal', ...BAND })
  expect(await term.find({ type: 'Text', text: '32 450' })).toBeDefined()
  expect(await term.find({ type: 'Text', text: '32 × пачки гречки' })).toBeDefined()
  expect(await term.find({ type: 'Link' })).toBeDefined()
  await term.unmount()

  const desk = await $.ui.mount({ plugin: 'x5-grechka-widget', surface: 'desktop', ...BAND })
  const card = await desk.find({ type: 'Svg' })
  expect(String(card?.props.alt)).toContain('32 450 токенов — это как 32 пачки гречки')
  const source = String(card?.props.source)
  expect(source).toContain('M115.622 41.0261')
  expect(source).not.toContain('#e30613')
  expect(source.match(/<use href="#p-grechka"/g)).toHaveLength(5)
  expect(source).toContain('id="gb43"')
  expect(source).not.toContain('<text')
  expect(await desk.findAll({ type: 'Svg' })).toHaveLength(2)
  expect(await desk.find({ type: 'Link' })).toBeDefined()
  const hidden = (await desk.findAll({ type: 'Box' })).find(b => b.props.display === 'none')
  expect(hidden?.props).toMatchObject({ position: 'absolute', display: 'none', left: 120 - 17 })

  await desk.select({ key: 'product', value: 'pelmeni' })
  expect(String((await desk.find({ type: 'Svg' }))?.props.source)).toContain('#p-pelmeni')
  expect(String((await desk.find({ type: 'Svg' }))?.props.alt)).toContain('324 пельменя')
  await desk.select({ key: 'product', value: 'grechka' })
  await desk.unmount()

  const { text } = await $.command.run({
    command: 'чек',
    args: '',
    origin: { kind: 'composer' },
    presentation: { isFullscreen: false, columns: 100 },
  })
  expect(text).toContain('ИТОГО СЪЕДЕНО:  32 450 ток.')
})
