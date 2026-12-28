import { describe, expect, it } from 'vitest'
import { formFields, submitLabel } from './content'

describe('form placeholder content', () => {
  it('takes fields and the verb from the label', () => {
    expect(formFields('Refund amount and reason').map(([n]) => n)).toEqual(['Amount', 'Reason'])
    expect(formFields('Password and email').map(([n]) => n)).toEqual(['Password', 'Email'])
    expect(submitLabel('Refund amount and reason')).toBe('Refund')
  })
  it('stays neutral when the label says nothing', () => {
    expect(formFields('Preferences').map(([n]) => n)).toEqual(['Details', 'Reference', 'Note'])
    expect(submitLabel('Preferences')).toBe('Submit')
  })
})
