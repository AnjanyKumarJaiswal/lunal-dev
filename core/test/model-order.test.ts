import { describe, expect, it } from 'vitest'
import { asListed, listedModels } from '../src/agents/model-list.js'

const model = (id: string, label: string) => ({ id, label })
const labels = (models: { label: string }[]) => models.map((m) => m.label)

/** As Claude Code 2.1.356 lists them. */
const reported = [
  model('default', 'Default (Opus 5.6)'),
  model('opus', 'Opus 5.6'),
  model('claude-opus-5-5', 'Opus 5.5'),
  model('sonnet', 'Sonnet 5.6'),
  model('claude-sonnet-5-5', 'Sonnet 5.5'),
  model('fable', 'Fable 5.2'),
  model('haiku', 'Haiku 5.5'),
  model('claude-fable-5-1', 'Fable 5.1'),
  model('claude-haiku-4-5-20251001', 'Haiku 4.5'),
  model('claude-sonnet-5', 'Sonnet 5'),
  model('claude-opus-5', 'Opus 5'),
  model('claude-fable-5', 'Fable 5'),
  model('claude-opus-4-8', 'Opus 4.8'),
]

describe('model order', () => {
  it('starts as the shared list does, then older ones by family, newest first', () => {
    const shared = labels(listedModels('claude-code')!)
    expect(labels(asListed('claude-code', reported))).toEqual([
      ...shared,
      'Opus 5',
      'Opus 4.8',
      'Fable 5.1',
      'Fable 5',
      'Sonnet 5',
      'Haiku 4.5',
      'Default (Opus 5.6)',
    ])
  })

  it('doesn’t depend on the order the agent reports', () => {
    expect(asListed('claude-code', reported.toReversed())).toEqual(asListed('claude-code', reported))
  })

  it('gives a model reported by its alias the listed id', () => {
    const fable = asListed('claude-code', reported).find((m) => m.label === 'Fable 5.2')
    expect(fable).toMatchObject({ id: 'claude-fable-5-2', aliases: ['fable'] })
  })

  it('leaves an older agent’s alias alone: it’s another model', () => {
    expect(asListed('claude-code', [model('fable', 'Fable 5.1')])).toEqual([model('fable', 'Fable 5.1')])
  })

  it('leaves agents without a list by hand as they are', () => {
    const models = [model('b', 'B'), model('a', 'A')]
    expect(asListed('opencode', models)).toEqual(models)
  })
})
