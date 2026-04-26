import { Badge } from '@/components/ui/badge'

type Status = 'draft' | 'sent' | 'paid' | 'overdue'

const CONFIG: Record<Status, { label: string; classes: string }> = {
  draft:   { label: 'Draft',   classes: 'bg-stone-100 text-stone-600 border-stone-200' },
  sent:    { label: 'Sent',    classes: 'bg-blue-50 text-blue-700 border-blue-200' },
  paid:    { label: 'Paid',    classes: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  overdue: { label: 'Overdue', classes: 'bg-red-50 text-red-700 border-red-200' },
}

export function StatusBadge({ status }: { status: string }) {
  const cfg = CONFIG[status as Status] ?? CONFIG.draft
  return (
    <Badge
      variant="outline"
      className={`text-xs font-medium border ${cfg.classes} px-2 py-0.5`}
    >
      {cfg.label}
    </Badge>
  )
}