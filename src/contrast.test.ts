import { describe, expect, it } from 'vitest'
import { EDITIONS } from './editions'
import css from './index.css?raw'

// WCAG 2.1 AA for normal text.
const MINIMUM = 4.5

const TEXT = ['--text-muted', '--text-soft', '--text-faint', '--accent-ink', '--warn-text']
const SURFACES = [
  '--bg',
  '--surface',
  '--surface-2',
  '--surface-sunken',
  '--surface-empty',
  '--surface-stripe',
  '--surface-bar',
  '--accent-tint',
  '--danger-soft-bg',
]

function tokensIn(selector: string): Record<string, string> {
  const start = css.indexOf(`${selector} {`)
  if (start < 0) throw new Error(`index.css has no ${selector} block`)
  const block = css.slice(start, css.indexOf('}', start))
  return Object.fromEntries([...block.matchAll(/(--[\w-]+):\s*([^;]+);/g)].map(([, name, value]) => [name, value]))
}

const dark = tokensIn(':root')
const THEMES = {
  dark,
  light: { ...dark, ...tokensIn(":root[data-theme='light']") },
}

function luminance(color: string | undefined): number {
  const hex = /^#([\da-f]{6})$/i.exec(color ?? '')?.[1]
  if (!hex) throw new Error(`Not a six-digit hex color: ${color}`)
  const [r, g, b] = [0, 2, 4].map((i) => {
    const channel = parseInt(hex.slice(i, i + 2), 16) / 255
    return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

function contrast(a: string | undefined, b: string | undefined): number {
  const [darker, lighter] = [luminance(a), luminance(b)].sort((x, y) => x - y)
  return (lighter + 0.05) / (darker + 0.05)
}

it('calculates known ratios', () => {
  expect(contrast('#000000', '#ffffff')).toBeCloseTo(21, 5)
  expect(contrast('#ffffff', '#767676')).toBeCloseTo(4.54, 2)
})

describe.each(Object.entries(THEMES))('%s theme', (theme, tokens) => {
  it.each(TEXT)('%s is readable on every surface', (text) => {
    for (const surface of SURFACES) {
      expect(contrast(tokens[text], tokens[surface]), `${text} on ${surface}`).toBeGreaterThanOrEqual(MINIMUM)
    }
  })

  // Hover text, which the browser test's scans never see.
  it('the minus button is readable on hover', () => {
    expect(contrast(tokens['--danger-fg-hover'], tokens['--danger-soft-bg-hover'])).toBeGreaterThanOrEqual(MINIMUM)
  })

  it.each(EDITIONS.filter((e) => e.status === 'live'))("$displayName's name is readable", ({ look }) => {
    const color = theme === 'light' ? look?.nameOnLight : look?.accent
    expect(contrast(color, tokens['--bg'])).toBeGreaterThanOrEqual(MINIMUM)
  })
})
