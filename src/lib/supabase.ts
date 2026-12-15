import { createClient } from '@supabase/supabase-js';

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
export const configured = Boolean(url && key);
export const supabase = createClient(url || 'http://localhost:1', key || 'missing');

/** Turns a Supabase error into something the shop can understand. */
export function errorText(e: unknown): string {
  const m = (e as { message?: string })?.message || String(e);
  if (/failed to fetch|networkerror|load failed/i.test(m)) return 'No internet connection. Check the internet and try again.';
  if (/invalid login/i.test(m)) return 'Mobile number or password is wrong.';
  if (/not confirmed|email address .* is invalid/i.test(m)) return 'Turn off "Confirm email" in Supabase, then create the login again. See README.md.';
  if (/database error saving new user|already registered/i.test(m)) return 'The owner login already exists. Log in instead.';
  if (/foreign key/i.test(m)) return 'This customer has orders, so it cannot be deleted.';
  if (/row-level security|permission denied/i.test(m)) return 'Your login is not allowed to do this.';
  if (/duplicate key/i.test(m)) return 'This already exists.';
  return m;
}

/** Supabase logins are keyed by email, so the mobile number is stored as an address that is never mailed. */
export const LOGIN_DOMAIN = 'tailor.capwaresystems.in';
export const tenDigits = (v: string) => { const d = v.replace(/\D/g, ''); return d.length > 10 ? d.replace(/^(0+|91)/, '') : d; };
export const loginEmail = (mobile: string) => `${tenDigits(mobile)}@${LOGIN_DOMAIN}`;
