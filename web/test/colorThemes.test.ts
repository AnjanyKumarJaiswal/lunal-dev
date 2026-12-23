import { describe, expect, it } from 'vitest'
import { COLOR_THEMES as PHONE, mix } from '../../mobile/src/lib/colorThemes'
import { COLOR_THEMES as WEB } from '../src/lib/colorTheme'

describe('color themes', () => {
  it('are the same in the phone app as on web', () => {
    expect(PHONE).toEqual(WEB)
  })

  it('mix as color-mix(in srgb) does', () => {
    expect(mix('#ffffff', 50, '#000000')).toBe('#808080')
    expect(mix('#cdd6f4', 100, '#1e1e2e')).toBe('#cdd6f4')
    expect(mix('#cdd6f4', 0, '#1e1e2e')).toBe('#1e1e2e')
    expect(mix('#0a0000', 87, '#000000')).toBe('#090000')
  })
})
