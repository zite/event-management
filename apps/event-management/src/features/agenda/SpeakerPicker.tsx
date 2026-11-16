import { X } from '@phosphor-icons/react';
import { useMemo, useState } from 'react';
import { Avatar, Checkbox, SearchInput, StatusBadge, cn } from '@project/shared/ui';
import type { SpeakerOption } from './queries';

/** A searchable checklist of speakers, with the chosen ones as removable chips above it. */
export function SpeakerPicker({
  speakers,
  value,
  onChange,
  disabled,
}: {
  speakers: SpeakerOption[];
  value: string[];
  onChange: (ids: string[]) => void;
  disabled?: boolean;
}) {
  const [query, setQuery] = useState('');
  const selected = value.map(id => speakers.find(s => s.id === id)).filter((s): s is SpeakerOption => !!s);
  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    return q ? speakers.filter(s => `${s.fullName} ${s.company}`.toLowerCase().includes(q)) : speakers;
  }, [speakers, query]);
  const toggle = (id: string, on: boolean) => onChange(on ? [...value, id] : value.filter(v => v !== id));

  return (
    <div className="flex flex-col gap-2">
      {selected.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {selected.map(s => (
            <span key={s.id} className="inline-flex h-8 items-center gap-2 rounded-full bg-sunken pl-1 pr-1 text-ui text-ink ring-1 ring-inset ring-line animate-pop-in">
              <Avatar name={s.fullName} src={s.headshot} size="xs" />
              <span className="max-w-[180px] truncate">{s.fullName}</span>
              <button
                type="button"
                disabled={disabled}
                onClick={() => toggle(s.id, false)}
                className="grid size-6 place-items-center rounded-full text-ink-3 transition-colors hover:bg-hover hover:text-ink"
                aria-label={`Remove ${s.fullName}`}
              >
                <X size={12} weight="bold" />
              </button>
            </span>
          ))}
        </div>
      )}
      <div className="overflow-hidden rounded-md border border-control bg-card">
        <div className="border-b border-line p-2">
          <SearchInput value={query} onChange={setQuery} placeholder="Search speakers" />
        </div>
        <div className="max-h-[248px] overflow-y-auto py-1" role="group" aria-label="Speakers">
          {shown.length === 0 && <p className="px-4 py-6 text-center text-ui text-ink-3">No speaker matches “{query}”.</p>}
          {shown.map(s => {
            const on = value.includes(s.id);
            return (
              <label
                key={s.id}
                className={cn(
                  'flex h-12 cursor-pointer items-center gap-3 px-3 transition-colors hover:bg-hover/70',
                  on && 'bg-accent/[0.05]',
                  disabled && 'pointer-events-none opacity-60',
                )}
              >
                <Checkbox checked={on} onCheckedChange={v => toggle(s.id, v)} disabled={disabled} />
                <Avatar name={s.fullName} src={s.headshot} size="sm" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-ui font-semibold text-ink">{s.fullName}</span>
                  {s.company && <span className="block truncate text-meta text-ink-3">{s.company}</span>}
                </span>
                <StatusBadge status={s.status} />
              </label>
            );
          })}
        </div>
      </div>
    </div>
  );
}
