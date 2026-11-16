import { Plus } from '@phosphor-icons/react';
import { useRef, useState } from 'react';
import { Button, Card, Input, Select, cn } from '@project/shared/ui';
import type { Member } from './queries';

/** One line to add a task: type, optionally pick a date and owner, press Enter. */
export function QuickAdd({
  team,
  defaultOwnerId,
  onAdd,
}: {
  team: Member[];
  defaultOwnerId: string | null;
  onAdd: (t: { task: string; dueDate: string | null; ownerId: string | null }) => void;
}) {
  const [title, setTitle] = useState('');
  const [due, setDue] = useState('');
  const [owner, setOwner] = useState<string>('');
  const inputRef = useRef<HTMLInputElement>(null);
  const ownerId = owner === '' ? defaultOwnerId : owner === 'none' ? null : owner;

  const submit = () => {
    const task = title.trim();
    if (!task) {
      inputRef.current?.focus();
      return;
    }
    onAdd({ task, dueDate: due || null, ownerId });
    setTitle('');
    setDue('');
    setOwner('');
    inputRef.current?.focus();
  };

  return (
    <Card className="p-2 transition-shadow focus-within:shadow-raised">
      <form
        className="flex flex-col gap-2 sm:flex-row sm:items-center"
        onSubmit={e => {
          e.preventDefault();
          submit();
        }}
      >
        <label className="flex min-w-0 flex-1 items-center gap-2.5 pl-3">
          <Plus size={18} className="shrink-0 text-ink-3" aria-hidden />
          <span className="sr-only">New task</span>
          <input
            ref={inputRef}
            value={title}
            onChange={e => setTitle(e.target.value)}
            maxLength={300}
            placeholder="Add a task, press Enter"
            className="h-10 min-w-0 flex-1 bg-transparent text-body text-ink placeholder:text-ink-3 focus:outline-none"
          />
        </label>
        <div className="flex items-center gap-2">
          <label className="min-w-0 flex-1 sm:w-[150px] sm:flex-none">
            <span className="sr-only">Due date</span>
            <Input type="date" value={due} onChange={e => setDue(e.target.value)} className={cn('h-9 text-ui', !due && 'text-ink-3')} />
          </label>
          <label className="min-w-0 flex-1 sm:w-[160px] sm:flex-none">
            <span className="sr-only">Owner</span>
            <Select value={owner} onChange={e => setOwner(e.target.value)} className="h-9 text-ui">
              <option value="">{defaultOwnerId ? `Me (${team.find(m => m.id === defaultOwnerId)?.name.split(' ')[0] ?? 'you'})` : 'No owner'}</option>
              {defaultOwnerId && <option value="none">No owner</option>}
              {team
                .filter(m => m.id !== defaultOwnerId)
                .map(m => (
                  <option key={m.id} value={m.id}>
                    {m.name}
                  </option>
                ))}
            </Select>
          </label>
          <Button type="submit" variant="primary" size="md" disabled={!title.trim()} className="shrink-0">
            Add
          </Button>
        </div>
      </form>
    </Card>
  );
}
