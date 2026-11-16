import { AnimatePresence, motion } from 'framer-motion';
import { useEffect } from 'react';
import { EVENT } from '@project/shared/event';
import { PageHeader, Tabs, pageEnter } from '@project/shared/ui';
import { navigate, useRoute } from '../../lib/router';
import { BudgetView } from './BudgetView';
import { useTasks } from './queries';
import { TasksView } from './TasksView';

type Tab = 'tasks' | 'budget';

export function PlanningPage() {
  const route = useRoute();
  const tab: Tab = route.segments[1] === 'budget' ? 'budget' : 'tasks';
  const tasks = useTasks();
  const open = tasks.data?.tasks.filter(t => t.status !== 'Done').length;

  useEffect(() => {
    // The page stays mounted through the section exit animation, so only redirect while the route is still ours.
    if (route.segments[0] === 'planning' && route.segments[1] !== 'tasks' && route.segments[1] !== 'budget') {
      const qs = route.query.toString();
      navigate(`/planning/tasks${qs ? `?${qs}` : ''}`, { replace: true });
    }
  }, [route.segments, route.query]);

  return (
    <motion.div variants={pageEnter} initial="hidden" animate="show" className="pb-16">
      <PageHeader title="Planning" description={`The tasks and the budget behind ${EVENT.name}`} className="pb-4" />
      <Tabs
        value={tab}
        onChange={v => navigate(`/planning/${v}`)}
        options={[
          { value: 'tasks', label: 'Tasks', count: open },
          { value: 'budget', label: 'Budget' },
        ]}
        className="mb-6"
      />
      <AnimatePresence mode="wait" initial={false}>
        <motion.div key={tab} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}>
          {tab === 'tasks' ? <TasksView /> : <BudgetView />}
        </motion.div>
      </AnimatePresence>
    </motion.div>
  );
}
