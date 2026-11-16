import { Flag } from '@phosphor-icons/react';
import { motion } from 'framer-motion';
import { Avatar, Badge, Tooltip, cn, easeOutExpo } from '@project/shared/ui';
import { dueLabel } from './dates';
import { isTempId, type Member, type Task } from './queries';
import { TaskCheck } from './TaskCheck';

export function TaskRow({
  task,
  owner,
  onToggle,
  onOpen,
}: {
  task: Task;
  owner: Member | null;
  onToggle: () => void;
  onOpen: () => void;
}) {
  const done = task.status === 'Done';
  const due = dueLabel(task);
  const pending = isTempId(task.id);
  return (
    <motion.li
      layout="position"
      initial={{ opacity: 0, height: 0 }}
      animate={{ opacity: 1, height: 'auto' }}
      exit={{ opacity: 0, height: 0 }}
      transition={{ duration: 0.32, ease: easeOutExpo }}
      className="overflow-hidden border-b border-line last:border-b-0"
    >
      <div className={cn('group/row relative flex min-h-12 items-center gap-3 px-4 transition-colors hover:bg-hover/70 sm:px-5', pending && 'opacity-60')}>
        <TaskCheck done={done} inProgress={task.status === 'In Progress'} onToggle={onToggle} label={task.task} disabled={pending} />
        <button
          type="button"
          onClick={onOpen}
          disabled={pending}
          className="min-w-0 flex-1 py-3 text-left text-ui after:absolute after:inset-0 focus-visible:outline-none focus-visible:after:rounded-md focus-visible:after:shadow-focus"
        >
          <span className={cn('line-clamp-2 break-words transition-colors duration-300 sm:line-clamp-1', done ? 'text-ink-3 line-through decoration-line-strong' : 'text-ink')}>{task.task}</span>
        </button>
        {task.priority === 'High' && !done && (
          <span className="flex shrink-0 items-center gap-1 text-meta font-semibold text-danger">
            <Flag size={14} weight="fill" aria-hidden />
            <span className="max-sm:sr-only">High</span>
          </span>
        )}
        {task.category && <Badge className={cn('hidden md:inline-flex', done && 'text-ink-3')}>{task.category}</Badge>}
        <span className="relative z-10 grid w-7 shrink-0 place-items-center">
          {owner ? (
            <Tooltip content={owner.name}>
              <span tabIndex={0} className="rounded-full focus-visible:outline-none focus-visible:shadow-focus">
                <Avatar name={owner.name} src={owner.image} size="sm" className={cn(done && 'opacity-60')} />
              </span>
            </Tooltip>
          ) : null}
        </span>
        <span
          className={cn(
            'tabular shrink-0 whitespace-nowrap text-right text-meta sm:w-[112px]',
            !due && 'text-ink-3',
            due?.tone === 'danger' && 'font-semibold text-danger',
            due?.tone === 'strong' && 'font-semibold text-ink',
            due?.tone === 'quiet' && 'text-ink-3',
          )}
        >
          {due?.text ?? ''}
        </span>
      </div>
    </motion.li>
  );
}
