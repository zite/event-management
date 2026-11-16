import { CaretRight, CheckCircle, ListChecks } from '@phosphor-icons/react';
import { AnimatePresence, motion } from 'framer-motion';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useAuth } from 'zitejs/auth';
import { normalizeEmail, plural } from '@project/shared/format';
import { Button, Card, EmptyState, ErrorState, Segmented, Select, Skeleton, cn, easeOutExpo } from '@project/shared/ui';
import { setQuery, useRoute } from '../../lib/router';
import { GROUPS, compareTasks, groupOf, type GroupId } from './dates';
import { QuickAdd } from './QuickAdd';
import { useSaveTask, useTasks, useTeam, type Member, type Task } from './queries';
import { TaskDialog } from './TaskDialog';
import { TaskRow } from './TaskRow';

const CATEGORIES = ['Venue', 'Program', 'Marketing', 'Logistics', 'Sponsors', 'Registration'];

/** How long a just-checked task stays put so the tick can land before it moves to Done. */
const SETTLE_MS = 650;

function TasksSkeleton() {
  return (
    <div className="flex flex-col gap-6" aria-busy aria-label="Loading tasks">
      {[3, 4].map((rows, g) => (
        <div key={g}>
          <Skeleton className="mb-3 ml-1 h-3 w-20" />
          <Card>
            {Array.from({ length: rows }).map((_, i) => (
              <div key={i} className="flex h-12 items-center gap-3 border-b border-line px-5 last:border-b-0">
                <Skeleton className="size-[22px] rounded-full" />
                <Skeleton className="h-3.5 w-[42%]" />
                <Skeleton className="ml-auto size-7 rounded-full" />
                <Skeleton className="h-3.5 w-16" />
              </div>
            ))}
          </Card>
        </div>
      ))}
    </div>
  );
}

const groupLabelClass: Record<GroupId, string> = {
  overdue: 'text-danger',
  week: 'text-ink-2',
  later: 'text-ink-2',
  none: 'text-ink-2',
  done: 'text-ink-3',
};

export function TasksView() {
  const { user } = useAuth();
  const route = useRoute();
  const tasksQ = useTasks();
  const teamQ = useTeam();
  const save = useSaveTask();
  const [doneOpen, setDoneOpen] = useState(false);
  const [settling, setSettling] = useState<Record<string, true>>({});
  const [editing, setEditing] = useState<Task | null>(null);
  const [highlight, setHighlight] = useState(false);
  const overdueRef = useRef<HTMLElement>(null);

  const scope = route.query.get('scope') === 'mine' ? 'mine' : 'everyone';
  const category = route.query.get('category') ?? '';
  const view = route.query.get('view');

  const team = teamQ.data?.members ?? [];
  const byId = useMemo(() => new Map<string, Member>(team.map(m => [m.id, m])), [team]);
  const meId = useMemo(() => {
    const email = normalizeEmail(user?.email);
    return team.find(m => normalizeEmail(m.email) === email)?.id ?? null;
  }, [team, user?.email]);

  const all = tasksQ.data?.tasks ?? [];
  const visible = all.filter(t => (scope === 'mine' ? t.ownerId === meId : true) && (category ? t.category === category : true));
  const groups = useMemo(() => {
    const map: Record<GroupId, Task[]> = { overdue: [], week: [], later: [], none: [], done: [] };
    for (const t of visible) map[groupOf(t, !!settling[t.id])].push(t);
    for (const g of Object.keys(map) as GroupId[]) map[g].sort(compareTasks);
    map.done.reverse();
    return map;
  }, [visible, settling]);

  const openCount = all.filter(t => t.status !== 'Done').length;
  const overdueCount = all.filter(t => groupOf(t) === 'overdue').length;

  // #/planning/tasks?view=overdue: bring the Overdue group into view and mark it for a moment.
  useEffect(() => {
    if (view !== 'overdue' || !tasksQ.data) return;
    const t1 = setTimeout(() => {
      overdueRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      setHighlight(true);
    }, 250);
    const t2 = setTimeout(() => setHighlight(false), 2600);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, [view, tasksQ.data]);

  const toggle = (t: Task) => {
    const next = t.status === 'Done' ? 'To Do' : 'Done';
    if (next === 'Done') {
      setSettling(s => ({ ...s, [t.id]: true }));
      setTimeout(
        () =>
          setSettling(s => {
            const { [t.id]: _, ...rest } = s;
            return rest;
          }),
        SETTLE_MS,
      );
    }
    save.mutate({ id: t.id, status: next });
  };

  const filtered = scope === 'mine' || !!category;

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center gap-3">
        <Segmented
          value={scope}
          onChange={v => setQuery({ scope: v === 'mine' ? 'mine' : null })}
          options={[
            { value: 'everyone', label: 'Everyone' },
            { value: 'mine', label: 'Mine' },
          ]}
        />
        <label className="w-[180px]">
          <span className="sr-only">Category</span>
          <Select value={category} onChange={e => setQuery({ category: e.target.value || null })} className="h-9 text-ui">
            <option value="">All categories</option>
            {CATEGORIES.map(c => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </Select>
        </label>
        {tasksQ.data && (
          <span className="tabular ml-auto text-meta text-ink-3">
            {plural(openCount, 'open task')}
            {overdueCount > 0 && <span className="font-semibold text-danger"> · {overdueCount} overdue</span>}
          </span>
        )}
      </div>

      <QuickAdd
        team={team}
        defaultOwnerId={scope === 'mine' ? meId : null}
        onAdd={t => save.mutate({ task: t.task, dueDate: t.dueDate, ownerId: t.ownerId, ...(category ? { category: category as never } : {}) })}
      />

      {tasksQ.isPending ? (
        <TasksSkeleton />
      ) : tasksQ.isError ? (
        <ErrorState error={tasksQ.error} onRetry={() => tasksQ.refetch()} />
      ) : all.length === 0 ? (
        <Card>
          <EmptyState icon={ListChecks} title="No tasks yet" description="Add the first thing that has to happen before the doors open, in the field above." />
        </Card>
      ) : visible.length === 0 ? (
        <Card>
          <EmptyState
            compact
            icon={CheckCircle}
            title={scope === 'mine' && !meId ? 'You’re not on the team list yet' : 'Nothing here'}
            description={scope === 'mine' ? 'No tasks are assigned to you with these filters.' : 'No tasks match this category.'}
            action={
              <Button size="sm" onClick={() => setQuery({ scope: null, category: null })}>
                Show every task
              </Button>
            }
          />
        </Card>
      ) : (
        <div className="flex flex-col gap-7">
          {GROUPS.map(g => {
            const rows = groups[g.id];
            if (g.id !== 'done' && rows.length === 0) return null;
            if (g.id === 'done' && rows.length === 0) return null;
            const collapsed = g.id === 'done' && !doneOpen;
            return (
              <section key={g.id} ref={g.id === 'overdue' ? overdueRef : undefined} className="scroll-mt-24" aria-labelledby={`group-${g.id}`}>
                <h3 id={`group-${g.id}`} className="mb-2.5 flex items-center gap-2 px-1">
                  {g.id === 'done' ? (
                    <button
                      type="button"
                      onClick={() => setDoneOpen(o => !o)}
                      aria-expanded={doneOpen}
                      className="-mx-1 flex items-center gap-1.5 rounded-sm px-1 text-micro uppercase text-ink-3 hover:text-ink-2"
                    >
                      <CaretRight size={12} weight="bold" className={cn('transition-transform duration-200', doneOpen && 'rotate-90')} />
                      {g.label}
                      <span className="tabular ml-1 rounded-full bg-sunken px-1.5 text-meta normal-case tracking-normal text-ink-2">{rows.length}</span>
                    </button>
                  ) : (
                    <>
                      <span className={cn('text-micro uppercase', groupLabelClass[g.id])}>{g.label}</span>
                      <span className="tabular text-meta text-ink-3">{rows.length}</span>
                    </>
                  )}
                </h3>
                <AnimatePresence initial={false}>
                  {!collapsed && (
                    <motion.div
                      initial={g.id === 'done' ? { opacity: 0, height: 0 } : false}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={{ opacity: 0, height: 0 }}
                      transition={{ duration: 0.3, ease: easeOutExpo }}
                      className="overflow-hidden"
                    >
                      <Card
                        className={cn(
                          'overflow-hidden transition-[box-shadow,background-color] duration-700',
                          g.id === 'overdue' && highlight && 'bg-danger/[0.04] shadow-[0_0_0_2px_rgb(var(--danger)/0.35)]',
                        )}
                      >
                        <ul>
                          <AnimatePresence initial={false}>
                            {rows.map(t => (
                              <TaskRow key={t.id} task={t} owner={t.ownerId ? (byId.get(t.ownerId) ?? null) : null} onToggle={() => toggle(t)} onOpen={() => setEditing(t)} />
                            ))}
                          </AnimatePresence>
                        </ul>
                      </Card>
                    </motion.div>
                  )}
                </AnimatePresence>
              </section>
            );
          })}
          {filtered && (
            <p className="text-center text-meta text-ink-3">
              Showing {plural(visible.length, 'task')} of {all.length}.{' '}
              <button type="button" className="font-semibold text-accent hover:underline" onClick={() => setQuery({ scope: null, category: null })}>
                Show every task
              </button>
            </p>
          )}
        </div>
      )}

      <TaskDialog task={editing} team={team} onClose={() => setEditing(null)} />
    </div>
  );
}
