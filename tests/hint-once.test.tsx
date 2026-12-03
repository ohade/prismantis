import { expect, mock, test } from './testing'

import { FIGURE_HINT } from '../hooks/figure'
import { HINT } from '../hooks/help'

const SUMMARY = { role: 'user' as const, text: 'summary', toolUses: [] }
const carriesHint = (context: readonly string[] | undefined) => (context ?? []).includes(HINT) && (context ?? []).includes(FIGURE_HINT)

test('the render hint rides your first prompt and every tenth after it, not each one', async ($, on) => {
  const seen: (readonly string[] | undefined)[] = []
  mock.env(on, {})
  on('prompt.submit', (_, e) => {
    seen.push(e.context)
    return { text: e.text, context: e.context }
  })
  for (let i = 0; i < 11; i++) await $.prompt.submit({ text: `prompt ${i}`, wait: false, origin: { kind: 'composer' } })
  expect(seen.map(carriesHint)).toEqual([true, false, false, false, false, false, false, false, false, false, true])
})

test('a compaction brings the render hint back on the next prompt', async ($, on) => {
  const seen: (readonly string[] | undefined)[] = []
  mock.env(on, {})
  on('prompt.submit', (_, e) => {
    seen.push(e.context)
    return { text: e.text, context: e.context }
  })
  on('session.compact', () => ({ messages: [SUMMARY] }))
  await $.prompt.submit({ text: 'first', wait: false, origin: { kind: 'composer' } })
  await $.prompt.submit({ text: 'second', wait: false, origin: { kind: 'composer' } })
  await $.session.compact({ trigger: 'manual', messages: [SUMMARY] })
  await $.prompt.submit({ text: 'after compaction', wait: false, origin: { kind: 'composer' } })
  await $.prompt.submit({ text: 'and again', wait: false, origin: { kind: 'composer' } })
  expect(seen.map(carriesHint)).toEqual([true, false, true, false])
})

test('a new conversation brings the render hint back on its first prompt', async ($, on) => {
  const seen: (readonly string[] | undefined)[] = []
  mock.env(on, {})
  on('prompt.submit', (_, e) => {
    seen.push(e.context)
    return { text: e.text, context: e.context }
  })
  on('session.start', () => ({ cwd: '/tmp' }))
  await $.prompt.submit({ text: 'first', wait: false, origin: { kind: 'composer' } })
  await $.prompt.submit({ text: 'second', wait: false, origin: { kind: 'composer' } })
  await $.session.start({ cwd: '/tmp', surface: 'terminal', isInteractive: true })
  await $.prompt.submit({ text: 'after clear', wait: false, origin: { kind: 'composer' } })
  expect(seen.map(carriesHint)).toEqual([true, false, true])
})
