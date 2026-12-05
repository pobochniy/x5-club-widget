/**
 * Смоук виджета в тест-ките моста DSH — без Claude Code и без GUI.
 * Запуск из checkout DSH:
 *   node --import tsx/esm /Users/viktorpobochniy/proj/x5-club-widget/dsh/smoke.ts
 */
import { createModTestKit, mock } from 'file:///Users/viktorpobochniy/deepseek-harness/packages/experimental/claude-code-mods/src/testing.ts'
import mod from './index.ts'

const kit = await createModTestKit({ mods: [mod] })
const saved = mock.store(kit.on)
mock.clock(kit.on, new Date('2026-12-05T12:00:00').getTime())
// В тест-ките нет дефолтного ответа на $.command.register (реальный хост его даёт).
kit.on('command.register', () => ({ value: undefined }))

await kit.$.session.start()
await kit.$.turn.complete({
  turnId: 't1',
  answer: 'ok',
  durationMs: 1000,
  reason: 'answer',
  isAborted: false,
  usage: { model: 'qwen', input_tokens: 2000, output_tokens: 1450, cache_creation_input_tokens: 29000, cache_read_input_tokens: 999999 },
})

const band = await kit.$.ui.mount({
  component: 'AbovePrompt',
  props: { hasSurvey: false, isWorking: false, maxRows: 10, bodyColumns: 120 },
})
const text = await band.text()
console.log('--- полоса над полем ввода ---')
console.log(text)

let failed = 0
const check = (cond: boolean, label: string): void => {
  console.log(`${cond ? '✓' : '✗'} ${label}`)
  if (!cond) failed++
}

check(text.includes('X5 Клуб'), 'в карточке есть заголовок')
check(text.includes('32 450'), 'токены за день посчитаны (32 450)')
check(text.includes('32 × пачки гречки'), 'токены переведены в пачки гречки')
check(saved.has('day'), 'день сохранён в $.store')

const receipt = await kit.$.command.run({ command: 'чек', args: [] })
console.log('--- /чек ---')
console.log(receipt.text)
check(receipt.text.includes('ИТОГО СЪЕДЕНО'), 'команда /чек отвечает чеком')

if (kit.reports.length) console.log('reports:', kit.reports)
await kit.dispose()
process.exit(failed === 0 ? 0 : 1)