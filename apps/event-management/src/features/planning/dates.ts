import { daysFromToday, plural } from '@project/shared/format';
import type { Task } from './queries';

export type GroupId = 'overdue' | 'week' | 'later' | 'none' | 'done';

export const GROUPS: { id: GroupId; label: string }[] = [
  { id: 'overdue', label: 'Overdue' },
  { id: 'week', label: 'This week' },
  { id: 'later', label: 'Later' },
  { id: 'none', label: 'No date' },
  { id: 'done', label: 'Done' },
];

export function groupOf(t: Pick<Task, 'status' | 'dueDate'>, treatAsOpen = false): GroupId {
  if (t.status === 'Done' && !treatAsOpen) return 'done';
  const d = daysFromToday(t.dueDate);
  if (d === null) return 'none';
  if (d < 0) return 'overdue';
  if (d <= 6) return 'week';
  return 'later';
}

/** "Tue, Nov 4", with the year when it isn't this year. */
export function fmtDue(ymd: string): string {
  const [y, m, d] = ymd.slice(0, 10).split('-').map(Number);
  const date = new Date(Date.UTC(y, m - 1, d));
  return date.toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    ...(y !== new Date().getFullYear() ? { year: 'numeric' } : {}),
    timeZone: 'UTC',
  });
}

export function dueLabel(t: Pick<Task, 'status' | 'dueDate'>): { text: string; tone: 'danger' | 'strong' | 'quiet' } | null {
  if (!t.dueDate) return null;
  const d = daysFromToday(t.dueDate);
  if (d === null) return null;
  if (t.status === 'Done') return { text: fmtDue(t.dueDate), tone: 'quiet' };
  if (d < 0) return { text: `Overdue ${plural(-d, 'day')}`, tone: 'danger' };
  if (d === 0) return { text: 'Today', tone: 'strong' };
  if (d === 1) return { text: 'Tomorrow', tone: 'strong' };
  if (d <= 6) return { text: `In ${d} days`, tone: 'quiet' };
  return { text: fmtDue(t.dueDate), tone: 'quiet' };
}

const PRIORITY_RANK: Record<string, number> = { High: 0, Medium: 1, Low: 2 };

export function compareTasks(a: Task, b: Task): number {
  const da = a.dueDate ?? '9999';
  const db = b.dueDate ?? '9999';
  if (da !== db) return da < db ? -1 : 1;
  const pa = PRIORITY_RANK[a.priority ?? ''] ?? 3;
  const pb = PRIORITY_RANK[b.priority ?? ''] ?? 3;
  if (pa !== pb) return pa - pb;
  return a.task.localeCompare(b.task);
}

export const todayYmd = () => {
  const n = new Date();
  return `${n.getFullYear()}-${String(n.getMonth() + 1).padStart(2, '0')}-${String(n.getDate()).padStart(2, '0')}`;
};
