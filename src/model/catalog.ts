import type { Catalog, CatalogComponent } from './schema'

const c = (
  id: string, name: string, archetype: CatalogComponent['archetype'], width: number, height: number,
  traits: CatalogComponent['traits'], description: string, props: [name: string, type: string, required?: boolean][],
): CatalogComponent => ({
  id, name, archetype, importPath: `@/components/ui/${id}`, description, traits,
  props: props.map(([n, type, required = false]) => ({ name: n, type, required })), defaultSize: { width, height },
})

/** Neutral starter catalog. Teams replace it by importing their own JSON. */
export const defaultCatalog: Catalog = {
  name: 'Starter kit',
  components: [
    c('data-table', 'DataTable', 'table', 760, 320, ['loads-data', 'collection', 'long-content'], 'Rows of records with columns', [['columns', 'ColumnDef[]', true], ['data', 'Row[]', true], ['onRowClick', '(row: Row) => void']]),
    c('item-list', 'ItemList', 'list', 420, 320, ['loads-data', 'collection', 'long-content'], 'Vertical list of items', [['items', 'Item[]', true], ['onSelect', '(item: Item) => void']]),
    c('detail-card', 'DetailCard', 'card', 420, 240, ['loads-data', 'record', 'long-content'], 'Fields of a single record', [['title', 'string', true], ['fields', 'Field[]', true]]),
    c('stat-tile', 'StatTile', 'stat', 220, 110, ['loads-data'], 'One headline number', [['label', 'string', true], ['value', 'string', true]]),
    c('chart', 'Chart', 'chart', 480, 260, ['loads-data', 'collection'], 'Values over time', [['series', 'Series[]', true]]),
    c('form', 'Form', 'form', 420, 320, ['user-input', 'mutates'], 'Fields with a submit button', [['fields', 'FormField[]', true], ['onSubmit', '(values: Values) => Promise<void>', true]]),
    c('search-input', 'SearchInput', 'input', 280, 44, ['filterable'], 'Narrows a collection on this screen', [['value', 'string', true], ['onChange', '(value: string) => void', true]]),
    c('filter-select', 'FilterSelect', 'select', 180, 44, ['filterable'], 'Filters a collection on this screen', [['options', 'Option[]', true], ['onChange', '(value: string) => void', true]]),
    c('button', 'Button', 'button', 140, 44, [], 'Navigates or opens something', [['variant', "'primary' | 'secondary'"], ['onClick', '() => void']]),
    c('action-button', 'ActionButton', 'button', 160, 44, ['mutates'], 'Sends a change to the server', [['onAction', '() => Promise<void>', true]]),
    c('danger-button', 'DangerButton', 'button', 160, 44, ['mutates', 'destructive', 'permissioned'], 'Irreversible action', [['onConfirm', '() => Promise<void>', true]]),
    c('dialog', 'Dialog', 'dialog', 480, 260, [], 'Content above the screen', [['open', 'boolean', true], ['onClose', '() => void', true]]),
    c('tabs', 'Tabs', 'tabs', 420, 44, [], 'Switches between views', [['tabs', 'Tab[]', true]]),
    c('text', 'Text', 'text', 300, 36, [], 'Heading or copy', [['children', 'ReactNode', true]]),
    c('side-nav', 'SideNav', 'nav', 200, 800, [], 'Main navigation', [['items', 'NavItem[]', true]]),
  ],
}
