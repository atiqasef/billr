// Pure invoice rules, shared by routes, pages and the PDF.

/** Midnight UTC of the given day. Due dates are stored as midnight UTC. */
export function startOfDayUTC(now: Date = new Date()): Date {
  return new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()),
  )
}

/** An invoice is still on time for the whole of its due date. */
export function isPastDue(dueDate: Date | string, now: Date = new Date()): boolean {
  return new Date(dueDate) < startOfDayUTC(now)
}

/** Status to show right now, before the stored status has been refreshed. */
export function displayStatus(
  status: string | null,
  dueDate: Date | string,
  now: Date = new Date(),
): string {
  if (status === 'sent' && isPastDue(dueDate, now)) return 'overdue'
  return status ?? 'draft'
}

/** Money is owed: the client has the invoice and has not paid. */
export function isUnpaid(status: string): boolean {
  return status === 'sent' || status === 'overdue'
}

export function hasPaymentDetails(user: {
  payoneerEmail: string | null
  wiseHandle: string | null
  bkashNumber: string | null
}): boolean {
  return Boolean(user.payoneerEmail || user.wiseHandle || user.bkashNumber)
}
