import { CaretDown, MagnifyingGlass, X } from '@phosphor-icons/react';
import { forwardRef, useId, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes } from 'react';
import { cn } from './cn';

const controlBase = [
  'w-full rounded-md border bg-card text-body text-ink placeholder:text-ink-3',
  'transition-[border-color,box-shadow,background-color] duration-150',
  'focus:border-accent focus:shadow-focus focus:outline-none',
  'disabled:cursor-not-allowed disabled:bg-sunken disabled:text-ink-3',
].join(' ');

export const Input = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement> & { invalid?: boolean }>(
  ({ className, invalid, ...props }, ref) => (
    <input
      ref={ref}
      className={cn(controlBase, 'h-10 px-3', invalid ? 'border-danger' : 'border-control', className)}
      aria-invalid={invalid || undefined}
      {...props}
    />
  ),
);
Input.displayName = 'Input';

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaHTMLAttributes<HTMLTextAreaElement> & { invalid?: boolean }>(
  ({ className, invalid, rows = 4, ...props }, ref) => (
    <textarea
      ref={ref}
      rows={rows}
      className={cn(controlBase, 'min-h-[88px] resize-y px-3 py-2.5', invalid ? 'border-danger' : 'border-control', className)}
      aria-invalid={invalid || undefined}
      {...props}
    />
  ),
);
Textarea.displayName = 'Textarea';

export const Select = forwardRef<HTMLSelectElement, SelectHTMLAttributes<HTMLSelectElement> & { invalid?: boolean }>(
  ({ className, invalid, children, ...props }, ref) => (
    <span className="relative block">
      <select
        ref={ref}
        className={cn(controlBase, 'h-10 appearance-none pl-3 pr-9', invalid ? 'border-danger' : 'border-control', className)}
        {...props}
      >
        {children}
      </select>
      <CaretDown size={14} weight="bold" className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-ink-3" />
    </span>
  ),
);
Select.displayName = 'Select';

/** Label, control, hint and error, laid out the same way everywhere. */
export function Field({
  label,
  hint,
  error,
  optional,
  className,
  children,
}: {
  label: string;
  hint?: ReactNode;
  error?: string | null;
  optional?: boolean;
  className?: string;
  children: (id: string) => ReactNode;
}) {
  const id = useId();
  return (
    <div className={cn('flex flex-col gap-1.5', className)}>
      <label htmlFor={id} className="flex items-baseline justify-between text-meta font-semibold text-ink-2">
        {label}
        {optional && <span className="font-normal text-ink-3">Optional</span>}
      </label>
      {children(id)}
      {error ? (
        <p className="animate-pop-in text-meta text-danger" role="alert">
          {error}
        </p>
      ) : hint ? (
        <p className="text-meta text-ink-3">{hint}</p>
      ) : null}
    </div>
  );
}

export function SearchInput({
  value,
  onChange,
  placeholder = 'Search',
  className,
  autoFocus,
}: {
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  className?: string;
  autoFocus?: boolean;
}) {
  return (
    <div className={cn('relative', className)}>
      <MagnifyingGlass size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-3" />
      <input
        value={value}
        onChange={e => onChange(e.target.value)}
        placeholder={placeholder}
        autoFocus={autoFocus}
        className={cn(controlBase, 'h-9 border-control pl-9 pr-8 text-ui')}
      />
      {value && (
        <button
          type="button"
          onClick={() => onChange('')}
          className="absolute right-2 top-1/2 grid size-6 -translate-y-1/2 place-items-center rounded-sm text-ink-3 hover:bg-hover hover:text-ink"
          aria-label="Clear search"
        >
          <X size={14} weight="bold" />
        </button>
      )}
    </div>
  );
}
