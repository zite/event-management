// @ts-ignore -- the platform-owned tsconfig has no resolveJsonModule; Vite and the endpoint bundler both import JSON.
import siteConfig from '../../../apps/event-site/zite.config.json';
import { EVENT } from '../event';

/**
 * The public Event Site's address. The admin and check-in apps send emails
 * that link to it, so it can't come from their own ZITE_APP_URL. A custom
 * domain in EVENT.siteUrl wins; otherwise the Event Site's zite.so address.
 */
export function siteUrl(): string {
  const custom = EVENT.siteUrl.trim().replace(/\/+$/, '');
  if (custom) return custom;
  const id = (siteConfig as { id?: string }).id;
  return id ? `https://${id}.zite.so` : '';
}

export const ticketUrl = (code: string) => `${siteUrl()}/ticket/${encodeURIComponent(code)}`;
export const portalUrl = () => `${siteUrl()}/portal`;
export const agendaUrl = () => `${siteUrl()}/agenda`;
export const registerUrl = () => `${siteUrl()}/register`;
