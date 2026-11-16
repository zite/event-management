import { Slot } from '@radix-ui/react-slot';
import { cva, type VariantProps } from 'class-variance-authority';
import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from 'react';
import { cn } from './cn';
import { Spinner } from './Spinner';

export const buttonVariants = cva(
  [
    'relative inline-flex select-none items-center justify-center gap-2 whitespace-nowrap font-semibold',
    'transition-[background-color,border-color,color,box-shadow,transform] duration-150 ease-out-expo',
    'active:translate-y-px disabled:pointer-events-none disabled:opacity-55',
    'focus-visible:outline-none focus-visible:shadow-focus',
  ],
  {
    variants: {
      variant: {
        primary:
          'bg-accent text-on-accent shadow-[inset_0_1px_0_rgb(255_255_255/0.16),0_1px_2px_rgb(var(--shadow)/0.22)] hover:bg-accent-strong',
        secondary: 'border border-line-strong bg-card text-ink shadow-hairline hover:border-control hover:bg-hover',
        ghost: 'text-ink-2 hover:bg-hover hover:text-ink',
        inverse: 'bg-ink text-paper hover:bg-ink/90',
        danger: 'bg-danger text-on-accent hover:bg-danger/90',
        'danger-ghost': 'text-danger hover:bg-danger/10',
        link: 'h-auto px-0 text-accent underline-offset-4 hover:underline active:translate-y-0',
      },
      size: {
        xs: 'h-7 rounded-sm px-2.5 text-meta',
        sm: 'h-8 rounded-sm px-3 text-ui',
        md: 'h-9 rounded-md px-3.5 text-ui',
        lg: 'h-11 rounded-md px-5 text-body',
        xl: 'h-14 rounded-lg px-7 text-title',
        icon: 'h-9 w-9 rounded-md',
        'icon-sm': 'h-8 w-8 rounded-sm',
      },
    },
    compoundVariants: [{ variant: 'link', className: 'h-auto px-0' }],
    defaultVariants: { variant: 'secondary', size: 'md' },
  },
);

export type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> &
  VariantProps<typeof buttonVariants> & {
    asChild?: boolean;
    loading?: boolean;
    icon?: ReactNode;
    iconRight?: ReactNode;
  };

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild, loading, icon, iconRight, children, disabled, ...props }, ref) => {
    const Comp = asChild ? Slot : 'button';
    if (asChild) {
      return (
        <Comp ref={ref} className={cn(buttonVariants({ variant, size }), className)} {...props}>
          {children}
        </Comp>
      );
    }
    return (
      <button
        ref={ref}
        type={props.type ?? 'button'}
        className={cn(buttonVariants({ variant, size }), className)}
        disabled={disabled || loading}
        aria-busy={loading || undefined}
        {...props}
      >
        {loading ? <Spinner className="size-4" /> : icon}
        {children}
        {!loading && iconRight}
      </button>
    );
  },
);
Button.displayName = 'Button';
