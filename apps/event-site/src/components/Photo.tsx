import { useState, type ImgHTMLAttributes } from 'react';
import { cn } from '@project/shared/ui';

/** An image that fades in over a sunken placeholder once it has loaded. */
export function Photo({ className, alt = '', onLoad, ...props }: ImgHTMLAttributes<HTMLImageElement>) {
  const [loaded, setLoaded] = useState(false);
  return (
    <img
      alt={alt}
      loading="lazy"
      decoding="async"
      onLoad={e => {
        setLoaded(true);
        onLoad?.(e);
      }}
      className={cn('size-full object-cover transition-opacity duration-700 ease-out-expo', loaded ? 'opacity-100' : 'opacity-0', className)}
      {...props}
    />
  );
}
