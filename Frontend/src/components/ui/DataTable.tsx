import { useState, ReactNode } from 'react'
import { Search, ChevronLeft, ChevronRight } from 'lucide-react'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'

interface Column<T> {
  key: string
  header: string
  render?: (row: T) => ReactNode
  className?: string
}

interface DataTableProps<T> {
  columns: Column<T>[]
  data: T[]
  total?: number
  page?: number
  pages?: number
  isLoading?: boolean
  onSearch?: (q: string) => void
  onPageChange?: (p: number) => void
  filters?: { label: string; options: { value: string; label: string }[]; onChange: (v: string) => void }[]
  actions?: ReactNode
  emptyMessage?: string
}

export default function DataTable<T extends { id: string }>({
  columns, data, total, page = 1, pages = 1,
  isLoading, onSearch, onPageChange, filters, actions, emptyMessage = 'Aucun résultat'
}: DataTableProps<T>) {
  const [search, setSearch] = useState('')

  const handleSearch = (v: string) => {
    setSearch(v)
    onSearch?.(v)
  }

  return (
    <div className="animate-fade-in">
      {/* Controls */}
      <div className="flex items-center gap-3 mb-4">
        {onSearch && (
          <div className="relative flex-1 max-w-sm">
            <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={search}
              onChange={e => handleSearch(e.target.value)}
              placeholder="Rechercher…"
              className="pl-9 h-9"
            />
          </div>
        )}
        {filters?.map((f, i) => (
          <Select key={i} onValueChange={f.onChange}>
            <SelectTrigger className="w-40 h-9">
              <SelectValue placeholder={f.label} />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="_all">Tous</SelectItem>
              {f.options.map(o => (
                <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        ))}
        <div className="ml-auto flex items-center gap-2">
          {total !== undefined && (
            <span className="text-xs text-muted-foreground">{total} résultat{total > 1 ? 's' : ''}</span>
          )}
          {actions}
        </div>
      </div>

      {/* Table */}
      <div className="border border-border rounded-lg overflow-hidden bg-card">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border bg-muted/40">
              {columns.map(col => (
                <th key={col.key} className={`text-left px-4 py-3 text-xs font-medium text-muted-foreground uppercase tracking-wide ${col.className ?? ''}`}>
                  {col.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {isLoading ? (
              Array.from({ length: 5 }).map((_, i) => (
                <tr key={i} className="border-b border-border/50">
                  {columns.map(col => (
                    <td key={col.key} className="px-4 py-3">
                      <div className="h-4 bg-muted rounded animate-pulse w-3/4" />
                    </td>
                  ))}
                </tr>
              ))
            ) : data.length === 0 ? (
              <tr>
                <td colSpan={columns.length} className="px-4 py-12 text-center text-muted-foreground text-sm">
                  {emptyMessage}
                </td>
              </tr>
            ) : (
              data.map(row => (
                <tr key={row.id} className="border-b border-border/50 hover:bg-muted/30 transition-colors">
                  {columns.map(col => (
                    <td key={col.key} className={`px-4 py-3 ${col.className ?? ''}`}>
                      {col.render ? col.render(row) : String((row as any)[col.key] ?? '—')}
                    </td>
                  ))}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      {pages > 1 && (
        <div className="flex items-center justify-between mt-4">
          <span className="text-xs text-muted-foreground">Page {page} sur {pages}</span>
          <div className="flex gap-1">
            <Button variant="outline" size="sm" onClick={() => onPageChange?.(page - 1)} disabled={page <= 1}>
              <ChevronLeft size={14} />
            </Button>
            <Button variant="outline" size="sm" onClick={() => onPageChange?.(page + 1)} disabled={page >= pages}>
              <ChevronRight size={14} />
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}
