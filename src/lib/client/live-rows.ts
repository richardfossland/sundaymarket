// Fletter sanntidsendringer inn i en liste — REN (ingen React/Supabase).
//
// `postgres_changes` sender med hele raden. Før ble den kastet, og hver skjerm
// hentet hele spillerlista på nytt for hver endrede rad: N mobiler × N endringer.

export interface RowChange<T> {
  eventType: 'INSERT' | 'UPDATE' | 'DELETE'
  new: T | Record<string, never>
  old: Partial<T>
}

export function mergeRow<T extends { id: string }>(rows: T[], change: RowChange<T>): T[] {
  if (change.eventType === 'DELETE') {
    return rows.some((r) => r.id === change.old.id) ? rows.filter((r) => r.id !== change.old.id) : rows
  }
  const row = change.new as T
  if (!row.id) return rows
  return rows.some((r) => r.id === row.id) ? rows.map((r) => (r.id === row.id ? row : r)) : [...rows, row]
}
