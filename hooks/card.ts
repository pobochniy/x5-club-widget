import { GLYPHS, UPM } from './font'
import { LOGO_PATHS, PNG } from './images'

export const plural = (n: number, [one, few, many]: [string, string, string]) => {
  const d = n % 10
  const dd = n % 100

  return d === 1 && dd !== 11 ? one : d >= 2 && d <= 4 && (dd < 12 || dd > 14) ? few : many
}

export const fmt = (n: number) => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ' ')

export const mood = (p: number) =>
  p < 25 ? 'лёгкий перекус' : p < 50 ? 'полкорзины' : p < 75 ? 'плотный обед' : 'почти всё съел'

export const BRAND = { dark: '#5FAF2D', green: '#6FC031', light: '#AAE641', orange: '#FA6400', ink: '#000000', muted: '#8A8F98' }

export const logo = (x: number, y: number, height: number, colored = false) => {
  const k = height / 120
  const [leaf, ...letters] = LOGO_PATHS
  const text = colored ? BRAND.ink : '#fff'
  return `<g transform="translate(${x} ${y}) scale(${k})"><path d="${leaf}" fill="${colored ? BRAND.dark : '#fff'}"/>${letters
    .map(d => `<path d="${d}" fill="${text}"/>`)
    .join('')}</g>`
}

export const GRAIN = `<pattern id="grain" width="4.6" height="4" patternUnits="userSpaceOnUse"><ellipse cx="1.5" cy="1.2" rx="1.4" ry="1" fill="#c47d45"/><ellipse cx="3.8" cy="3.2" rx="1.4" ry="1" fill="#9a5226"/></pattern>`

const img = (href: string) => `<image href="${href}" x="0" y="0" width="48" height="48"/>`

export const ART: Record<string, string> = {
  grechka: `
<defs>
  <linearGradient id="bag" x1="0" x2="1"><stop offset="0" stop-color="#d9bc87"/><stop offset=".45" stop-color="#f4e6c8"/><stop offset="1" stop-color="#c9a66b"/></linearGradient>
  <radialGradient id="gr" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#b8743f"/><stop offset="1" stop-color="#6b3416"/></radialGradient>
</defs>
<ellipse cx="24" cy="45" rx="13" ry="2.2" fill="#000" opacity=".1"/>
<path d="M11 9 L13.5 6 L16 9 L18.5 6 L21 9 L23.5 6 L26 9 L28.5 6 L31 9 L33.5 6 L36 9 L37.5 41 Q37.6 44 34.5 44 H13.5 Q10.4 44 10.5 41 Z" fill="url(#bag)"/>
<path d="M11 9 H36 L36.3 14 H10.8 Z" fill="#000" opacity=".08"/>
<rect x="15" y="18" width="18" height="19" rx="5" fill="url(#gr)"/>
<rect x="15" y="18" width="18" height="19" rx="5" fill="url(#grain)" opacity=".9"/>
<rect x="16.5" y="19.5" width="4" height="15" rx="2" fill="#fff" opacity=".25"/>
<path d="M14 10 L15 41" stroke="#fff" stroke-width="2.2" opacity=".35" stroke-linecap="round"/>`,
  pelmeni: `
<defs>
  <radialGradient id="dough" cx=".4" cy=".35" r=".75"><stop offset="0" stop-color="#fffaf0"/><stop offset=".7" stop-color="#f3e2bf"/><stop offset="1" stop-color="#d9bb86"/></radialGradient>
</defs>
<ellipse cx="24" cy="41" rx="17" ry="3" fill="#000" opacity=".1"/>
<path d="M6 32 C6 13 42 13 42 32 C35 40 13 40 6 32 Z" fill="url(#dough)"/>
<path d="M6 32 C13 39 35 39 42 32" fill="none" stroke="#c9a46b" stroke-width="1.6" opacity=".7"/>
<path d="M11 23 q2.5 2.5 1.5 6 M17 19 q2.5 2.5 1.5 6 M24 17.5 q2.5 2.5 1.5 6 M31 19 q2.5 2.5 1.5 6 M37 23 q2.5 2.5 1.5 6" fill="none" stroke="#d2b07a" stroke-width="1.3" stroke-linecap="round"/>
<ellipse cx="17" cy="26" rx="6" ry="3" fill="#fff" opacity=".55"/>`,
  baton: img(PNG.bread!),
  moloko: img(PNG.milk!),
  banany: img(PNG.banana!),
}

export type Card = {
  tokens: string
  count: string
  unitsLabel: string
  product: string
  full: number
  hasPartial: boolean
  extra: string
  moodLabel: string
  percent: number
  barColor: string
}

const W = 880
const H = 96

type TextOpts = { size: number; fill: string; bold?: boolean; anchor?: 'start' | 'middle' | 'end'; ls?: number }

export const typesetter = () => {
  const used = new Map<string, string>()
  const glyph = (ch: string, o: TextOpts) => {
    const table = GLYPHS[o.bold ? 'bold' : 'regular']
    return table[ch] ?? table['?']!
  }
  const width = (s: string, o: TextOpts) =>
    [...s].reduce((w, ch) => w + (glyph(ch, o)[0] * o.size) / UPM + (o.ls ?? 0), 0) - (o.ls ?? 0)
  const text = (s: string, x: number, y: number, o: TextOpts) => {
    const k = o.size / UPM
    let cx = o.anchor === 'end' ? x - width(s, o) : o.anchor === 'middle' ? x - width(s, o) / 2 : x
    let out = ''
    for (const ch of s) {
      const [adv, d] = glyph(ch, o)
      if (d) {
        const id = `g${o.bold ? 'b' : 'r'}${ch.codePointAt(0)}`
        used.set(id, d)
        out += `<use href="#${id}" transform="translate(${Math.round(cx * 10) / 10} ${y}) scale(${k})"/>`
      }
      cx += adv * k + (o.ls ?? 0)
    }
    return `<g fill="${o.fill}">${out}</g>`
  }
  const defs = () => [...used].map(([id, d]) => `<path id="${id}" d="${d}"/>`).join('')
  return { text, width, defs }
}

export const cardSvg = (c: Card) => {
  const { text, width, defs } = typesetter()
  const slots = Array.from({ length: c.full + (c.hasPartial || c.full === 0 ? 1 : 0) }, (_, i) => {
    const isFaded = i >= c.full
    return `<use href="#p-${c.product}" x="${448 + i * 36}" y="22" width="50" height="50"${isFaded ? ' opacity=".3"' : ''}/>`
  }).join('')
  const badgeText: TextOpts = { size: 12, bold: true, fill: '#fff', anchor: 'middle' }
  const badgeW = 16 + width(c.extra, badgeText)
  const badge = c.extra
    ? `<g transform="translate(${600 - badgeW / 2 + 22} 21) rotate(-5)"><rect x="0" y="-9" width="${badgeW}" height="20" rx="7" fill="${BRAND.orange}"/>` +
      `${text(c.extra, badgeW / 2, 5.5, badgeText)}</g>`
    : ''
  const bar = Math.max(0, Math.min(100, c.percent))
  const title: TextOpts = { size: 14, bold: true, fill: '#fff', ls: -0.42 }
  const label: TextOpts = { size: 11, fill: BRAND.muted }
  const big: TextOpts = { size: 24, bold: true, fill: BRAND.ink, ls: -0.72 }

  const body = `
<rect x="4" y="4" width="${W - 8}" height="${H - 12}" rx="18" fill="#fff" filter="url(#sh)"/>
<g clip-path="url(#card)"><rect x="4" y="4" width="188" height="${H - 12}" fill="url(#brand)"/></g>
${logo(18, 17, 26)}
${text('Сколько съел', 18, 64, title)}${text('твой Клод?', 18, 80, title)}
${text('Сегодня', 208, 30, label)}${text('токенов', 208, 72, label)}
${text('Это как', 334, 30, label)}${text(c.unitsLabel, 334, 72, label)}
${text(c.moodLabel, 664, 34, label)}
${text(c.tokens, 208, 56, big)}
${text(c.count, 334, 56, big)}${text('×', 334 + width(c.count, big) + 6, 56, { size: 15, fill: BRAND.muted })}
<path d="M322 24 V72 M650 24 V72 M820 24 V72" stroke="#ececec"/>
${slots}${badge}
<rect x="664" y="46" width="88" height="10" rx="5" fill="#eef0f2"/>
${bar > 0 ? `<rect x="664" y="46" width="${Math.max(10, bar * 0.88)}" height="10" rx="5" fill="${c.barColor}"/>` : ''}
${text(`${Math.round(c.percent)}%`, 808, 57, { size: 18, bold: true, fill: BRAND.ink, anchor: 'end', ls: -0.54 })}
<rect x="830" y="29" width="40" height="34" rx="12" fill="#f0f8e8"/>
<g transform="translate(834 37)" fill="none" stroke="${BRAND.dark}" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">
  <path d="M1 7 H17 L15 17 H3 Z"/><path d="M5 7 L8 1 M13 7 L10 1"/><path d="M7 10 V14 M11 10 V14"/>
</g>
<path d="M859 44 l3 3 l3 -3" fill="none" stroke="${BRAND.muted}" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>`

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">
<defs>
  <filter id="sh" x="-5%" y="-30%" width="110%" height="160%"><feDropShadow dx="0" dy="2" stdDeviation="3" flood-color="#000" flood-opacity=".1"/></filter>
  <clipPath id="card"><rect x="4" y="4" width="${W - 8}" height="${H - 12}" rx="18"/></clipPath>
  <linearGradient id="brand" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${BRAND.dark}"/><stop offset="1" stop-color="${BRAND.green}"/></linearGradient>
  ${GRAIN}
  <symbol id="p-${c.product}" viewBox="0 0 48 48">${ART[c.product] ?? ''}</symbol>
  ${defs()}
</defs>${body}
</svg>`
}

export const restockSvg = () => {
  const { text, defs } = typesetter()
  const body = `
<rect x="4" y="2" width="${W - 8}" height="54" rx="18" fill="url(#rs)"/>
<image href="${PNG.points}" x="14" y="5" width="48" height="48"/>
<g transform="translate(72 10) rotate(-2)"><rect x="0" y="0" width="212" height="22" rx="7" fill="${BRAND.ink}"/>
${text('Claude съел все запасы!', 10, 15.5, { size: 14, bold: true, fill: '#fff', ls: -0.42 })}</g>
${text('Пополните их в «Пятёрочке» — с баллами X5 Клуба', 74, 47, { size: 13, bold: true, fill: '#fff', ls: -0.2 })}
${logo(W - 104, 18, 22)}`
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} 60" width="${W}" height="60">
<defs><linearGradient id="rs" x1="0" x2="1"><stop offset="0" stop-color="${BRAND.dark}"/><stop offset=".6" stop-color="${BRAND.green}"/><stop offset="1" stop-color="${BRAND.light}"/></linearGradient>${defs()}</defs>${body}
</svg>`
}
