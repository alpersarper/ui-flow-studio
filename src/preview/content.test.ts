import { describe, expect, it } from 'vitest'
import { dataFields, formFields, submitLabel } from './content'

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

describe('table and card placeholder content', () => {
  const names = (label: string, note?: string) => dataFields(label, note).map((f) => f.name)
  it('lets a column note win, including words it does not know', () => {
    expect(names('Members', 'Columns: name, email, role and seat.')).toEqual(['Name', 'Email', 'Role', 'Seat'])
    expect(formFields('Invite form', 'Fields: email, role').map(([n]) => n)).toEqual(['Email', 'Role'])
  })
  it('reads words from the label and the note', () => {
    expect(names('Roles', 'Shows when each was last updated')).toEqual(['Name', 'Role', 'Updated'])
  })
  it('never invents money', () => {
    expect(names('Members')).toEqual(['Name', 'Status', 'Updated'])
  })
})
