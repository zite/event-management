import { str, strOrNull, num, ymdOrNull } from './sql';

/** Shapes and coercions for the Planning area (tasks and budget lines). */

export const TASK_STATUSES = ['To Do', 'In Progress', 'Done'] as const;
export const TASK_CATEGORIES = ['Venue', 'Program', 'Marketing', 'Logistics', 'Sponsors', 'Registration'] as const;
export const PRIORITIES = ['High', 'Medium', 'Low'] as const;
export const BUDGET_CATEGORIES = ['Venue', 'Catering', 'AV & Production', 'Marketing', 'Travel', 'Swag', 'Staffing', 'Other'] as const;
export const BUDGET_STATUSES = ['Estimated', 'Committed', 'Paid'] as const;

export type TaskRow = {
  id: string;
  task: string;
  status: (typeof TASK_STATUSES)[number];
  ownerId: string | null;
  dueDate: string | null;
  category: string | null;
  priority: string | null;
  notes: string;
};

export type BudgetRow = {
  id: string;
  item: string;
  category: string | null;
  vendor: string;
  planned: number;
  actual: number;
  status: (typeof BUDGET_STATUSES)[number];
  dueDate: string | null;
  notes: string;
};

/**
 * A user field's value as one id. The table client hands back an id or an
 * array of ids; tolerate an object with an id, or a Postgres array literal,
 * so a change in the wire shape can't silently drop every owner.
 */
export function userIdOf(v: unknown): string | null {
  if (v == null) return null;
  if (Array.isArray(v)) return userIdOf(v[0]);
  if (typeof v === 'object') return userIdOf((v as { id?: unknown }).id);
  const s = String(v).trim().replace(/^\{|\}$/g, '').split(',')[0]?.replace(/^"|"$/g, '').trim();
  return s ? s : null;
}

const oneOf = <T extends readonly string[]>(list: T, v: unknown): T[number] | null => {
  const s = str(v);
  return (list as readonly string[]).includes(s) ? (s as T[number]) : null;
};

export function toTaskRow(r: Record<string, unknown>): TaskRow {
  return {
    id: str(r.id),
    task: str(r.task) || 'Untitled task',
    status: oneOf(TASK_STATUSES, r.status) ?? 'To Do',
    ownerId: userIdOf(r.owner),
    dueDate: ymdOrNull(r.dueDate),
    category: strOrNull(r.category),
    priority: strOrNull(r.priority),
    notes: str(r.notes),
  };
}

export function toBudgetRow(r: Record<string, unknown>): BudgetRow {
  return {
    id: str(r.id),
    item: str(r.item) || 'Untitled line',
    category: strOrNull(r.category),
    vendor: str(r.vendor),
    planned: num(r.planned),
    actual: num(r.actual),
    status: oneOf(BUDGET_STATUSES, r.status) ?? 'Estimated',
    dueDate: ymdOrNull(r.dueDate),
    notes: str(r.notes),
  };
}
