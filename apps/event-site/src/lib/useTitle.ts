import { useEffect } from 'react';
import { EVENT, eventDateRangeShort } from '@project/shared/event';

/** "Agenda · Fieldwork 2027", or the event's own title on the home page. */
export function useTitle(title?: string | null) {
  useEffect(() => {
    document.title = title
      ? `${title} · ${EVENT.name}`
      : `${EVENT.name} · ${eventDateRangeShort()}, ${EVENT.venue.city.split(',')[0]}`;
  }, [title]);
}
