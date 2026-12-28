import { TRAITS } from '@/model'

interface Issue { path: PropertyKey[]; message: string }

const valueAt = (json: unknown, path: PropertyKey[]) => path.reduce<unknown>((v, key) => (v as Record<PropertyKey, unknown> | undefined)?.[key], json)

/** Says what is wrong with a catalog file in terms of the file, not of the validator. */
export function catalogErrors(json: unknown, issues: Issue[]): string {
  const lines = issues.map(({ path, message }) => {
    const [root, index, field] = path
    if (root !== 'components' || typeof index !== 'number') {
      return root === 'components' ? 'It needs a "components" list with at least one component.' : root === 'name' ? 'It needs a "name" for the catalog.' : message
    }
    const name = valueAt(json, ['components', index, 'name'])
    const who = typeof name === 'string' && name ? `Component "${name}"` : `Component number ${index + 1}`
    if (field === undefined) return `${who} is not an object.`
    if (field === 'traits') {
      const help = `Traits say what it does. Use [] if nothing applies, or any of: ${TRAITS.join(', ')}.`
      return path.length > 3 ? `${who} has an unknown trait "${String(valueAt(json, path))}". ${help}` : `${who} needs a "traits" list. ${help}`
    }
    const where = path.slice(2).join('.')
    return valueAt(json, path) === undefined ? `${who} is missing "${where}".` : `${who} has a wrong value for "${where}".`
  })
  const unique = [...new Set(lines)]
  return `${unique.slice(0, 2).join(' ')}${unique.length > 2 ? ` And ${unique.length - 2} more problems.` : ''}`
}
