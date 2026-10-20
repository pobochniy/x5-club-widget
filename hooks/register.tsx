import { atom, read, update } from 'claude-code'
import type { EngineInterface, Register } from 'claude-code'

import type { Day, Fill } from '../types'
import { BRAND, cardSvg, fmt, mood, plural, restockSvg } from './card'

const GREEN = BRAND.green
const ORANGE = BRAND.orange
const RESTOCK_URL = 'https://5ka.ru'
const PICKER_COLS = 17

type Product = { label: string; icon: string; per: number; forms: [string, string, string]; of: string }

export const PRODUCTS: Record<string, Product> = {
  grechka: { label: 'Гречка', icon: '🌾', per: 1000, forms: ['пачка', 'пачки', 'пачек'], of: ' гречки' },
  pelmeni: { label: 'Пельмени', icon: '🥟', per: 100, forms: ['пельмень', 'пельменя', 'пельменей'], of: '' },
  baton: { label: 'Батон', icon: '🍞', per: 2000, forms: ['батон', 'батона', 'батонов'], of: '' },
  moloko: { label: 'Молоко', icon: '🥛', per: 1500, forms: ['пакет', 'пакета', 'пакетов'], of: ' молока' },
  banany: { label: 'Бананы', icon: '🍌', per: 300, forms: ['банан', 'банана', 'бананов'], of: '' },
}

const day = atom({ plugin: 'x5-grechka-widget', key: 'day' } as const, { date: '', tokens: 0 })
const product = atom({ plugin: 'x5-grechka-widget', key: 'product' } as const, 'grechka')
const fill = atom({ plugin: 'x5-grechka-widget', key: 'fill' } as const, null)


const today = async ($: EngineInterface) => {
  const d = new Date(await $.clock.now())
  const pad = (n: number) => String(n).padStart(2, '0')

  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

const tokensToday = async ($: EngineInterface) => {
  const { date, tokens } = await read($, day)

  return date === (await today($)) ? tokens : 0
}


export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    const saved = (await $.store.get('day')) as Day | undefined
    const pick = (await $.store.get('product')) as string | undefined
    if (saved) await update($, day, () => saved)
    if (pick && PRODUCTS[pick]) await update($, product, () => pick)
    await $.command.register({ name: 'чек', description: 'Продуктовый чек: что сегодня съел Claude' })

    return next(e)
  })

  on('turn.complete', async ($, e, next) => {
    const u = e.usage
    if (u) {
      const eaten = u.input_tokens + u.output_tokens + u.cache_creation_input_tokens
      const date = await today($)
      const next_: Day = await update($, day, d => ({ date, tokens: (d.date === date ? d.tokens : 0) + eaten }))
      await $.store.set('day', next_)
    }

    return next(e)
  })

  on('session.measure', async ($, e, next) => {
    const limits = e.rateLimits.map(r => r.percentUsed)
    const value: Fill | null = limits.length
      ? { percent: Math.max(...limits), source: 'limit' }
      : e.context.percent !== undefined
        ? { percent: e.context.percent, source: 'context' }
        : null
    await update($, fill, () => value)

    return next(e)
  })

  on('command.run', { command: 'чек' }, async $ => {
    const tokens = await tokensToday($)
    const p = PRODUCTS[await read($, product)]!
    const n = Math.floor(tokens / p.per)
    const lines = [
      '      X5 КЛУБ × CLAUDE',
      '        кассовый чек',
      `        ${await today($)}`,
      '------------------------------',
      `${p.icon} ${p.label}, 1 шт = ${fmt(p.per)} ток.`,
      `   ${fmt(n)} × ${fmt(p.per)}  =  ${fmt(n * p.per)} ток.`,
      '------------------------------',
      `ИТОГО СЪЕДЕНО:  ${fmt(tokens)} ток.`,
      '',
      'Это также:',
      ...Object.values(PRODUCTS)
        .filter(o => o !== p)
        .map(o => {
          const k = Math.floor(tokens / o.per)
          return `  ${o.icon} ${fmt(k)} ${plural(k, o.forms)}${o.of}`
        }),
      '',
      '  Спасибо, что кормите Claude!',
      '  Копите баллы X5 Клуба',
    ]

    return { text: '```\n' + lines.join('\n') + '\n```' }
  })

  on('ui.render', { component: 'AbovePrompt' }, async ($, e, next) => {
    if (e.props.hasSurvey) return next(e)

    const els = $.ui.resolve(e)
    const { Box, Text, Link } = els
    const Select = e.surface !== 'mobile' && 'Select' in els ? els.Select : null
    const tokens = await tokensToday($)
    const productId = await read($, product)
    const f = await read($, fill)
    const p = PRODUCTS[productId]!
    const units = tokens / p.per
    const n = Math.floor(units)
    const full = Math.min(5, n)
    const percent = Math.round(f?.percent ?? 0)
    const isEmpty = f?.source === 'limit' && percent >= 100
    const color = percent >= 75 ? ORANGE : GREEN
    const moodLabel =
      (f ? `Запасы — ${mood(percent)}` : 'Запасы — ждём первый ответ') + (f?.source === 'context' ? ' (контекст)' : '')
    const unitsText = `${plural(n, p.forms)}${p.of}`
    const picker = Select ? (
      <Select
        key="product"
        value={productId}
        options={Object.entries(PRODUCTS).map(([value, o]) => ({ value, label: `${o.icon} ${o.label}` }))}
        onSelect={async (value: string) => {
          await update($, product, () => value)
          await $.store.set('product', value)
        }}
      />
    ) : null

    if (e.surface !== 'terminal' && 'Svg' in els) {
      const { Svg } = els
      const svg = cardSvg({
        tokens: fmt(tokens),
        count: fmt(n),
        unitsLabel: unitsText,
        product: productId,
        full,
        hasPartial: full < 5 && units > full,
        extra: n > 5 ? `+${fmt(n - 5)}` : '',
        moodLabel,
        percent,
        barColor: color,
      })

      return (
        <Box key="card" flexDirection="column" gap={1}>
          <Svg source={svg} alt={`Сегодня ${fmt(tokens)} токенов — это как ${fmt(n)} ${unitsText}. Запасы: ${percent}%`} />
          {picker ? (
            <Box position="absolute" top={0} left={Math.max(0, e.props.bodyColumns - PICKER_COLS)} display="none" hover={{ display: 'flex' }}>
              {picker}
            </Box>
          ) : null}
          {isEmpty ? (
            <Box flexDirection="row" flexWrap="wrap" alignItems="center" gap={2}>
              <Svg source={restockSvg()} alt="Claude съел все запасы! Пополните их в «Пятёрочке» — с баллами X5 Клуба" />
              <Link href={RESTOCK_URL} label="Перейти в «Пятёрочку» →" />
            </Box>
          ) : null}
        </Box>
      )
    }

    const filled = Math.round(Math.min(100, percent) / 10)

    return (
      <Box flexDirection="column">
        <Box flexDirection="row" flexWrap="wrap" alignItems="center" gap={2} borderStyle="round" borderColor={GREEN} paddingX={1}>
          <Box backgroundColor={GREEN} paddingX={1}>
            <Text color="#ffffff" bold>X5 Клуб · Сколько съел твой Клод?</Text>
          </Box>
          <Box flexDirection="column">
            <Text dimColor>Сегодня</Text>
            <Text bold>{fmt(tokens)} <Text dimColor>токенов</Text></Text>
          </Box>
          <Box flexDirection="column">
            <Text dimColor>Это как</Text>
            <Text bold>{fmt(n)} × <Text dimColor>{unitsText}</Text></Text>
          </Box>
          <Text>
            {p.icon.repeat(full)}
            {full < 5 && units > full ? <Text dimColor>{p.icon}</Text> : ''}
            {n > 5 ? <Text dimColor> +{fmt(n - 5)}</Text> : ''}
          </Text>
          <Box flexDirection="column">
            <Text dimColor>{moodLabel}</Text>
            <Text>
              <Text color={color}>{'█'.repeat(filled)}</Text>
              <Text dimColor>{'░'.repeat(10 - filled)}</Text> <Text bold>{percent}%</Text>
            </Text>
          </Box>
          {picker}
        </Box>
        {isEmpty ? (
          <Box flexDirection="row" flexWrap="wrap" gap={1} borderStyle="round" borderColor={ORANGE} paddingX={1}>
            <Text bold>🛒 Claude съел все запасы!</Text>
            <Link href={RESTOCK_URL} label="Пополнить в «Пятёрочке» с баллами X5 Клуба →" />
          </Box>
        ) : null}
      </Box>
    )
  })
}
