/**
 * "Text Mum: ETA 19:36": a short text, opened in the phone's Messages app
 * with the number and body filled in. A web app can't send the text itself;
 * the person taps Send. No DOM here, so it is unit-tested with `node --test`.
 */
import { formatTime, type Estimate, type Journey } from './eta-service.ts';

export type MessageStyle = 'eta' | 'pickup';

/**
 * "Leaving now 🚆 ETA Wendouree 19:36" ("On the 17:58 🚆 ETA …" when you said
 * which service), or for whoever is collecting you, "Hi Mum, please pick me
 * up at Wendouree station at 19:36 🚆" (`to`: the contact's name, if set).
 */
export function textMessage(
  home: string,
  est: Estimate,
  onboard = false,
  style: MessageStyle = 'eta',
  to?: string
): string {
  if (style === 'pickup') {
    const hi = to?.trim() ? `Hi ${to.trim()}` : 'Hi';
    return `${hi}, please pick me up at ${home} station at ${formatTime(est.eta)} 🚆`;
  }
  const lead = onboard
    ? `On the ${formatTime(est.journey.dep)}`
    : 'Leaving now';
  return `${lead} 🚆 ETA ${home} ${formatTime(est.eta)}`;
}

/**
 * The message for a service you haven't started a trip on: the one on the
 * board, or one you tapped. "Catching the 17:58 🚆 ETA Wendouree 19:23" (or
 * "On the …" once it has left), at its timetabled arrival.
 */
export function plannedMessage(
  home: string,
  j: Journey,
  now: number,
  style: MessageStyle = 'eta',
  to?: string
): string {
  const est: Estimate = { journey: j, delay: 0, eta: j.arr, boardedAt: now };
  if (style === 'pickup') return textMessage(home, est, false, style, to);
  const lead = j.dep > now ? 'Catching' : 'On';
  return `${lead} the ${formatTime(j.dep)} 🚆 ETA ${home} ${formatTime(j.arr)}`;
}

/** A number a dialler accepts (digits, a leading +), or null if it can't be a phone number. */
export function cleanTel(input: string): string | null {
  const plus = input.trim().startsWith('+');
  const digits = input.replace(/\D/g, '');
  if (digits.length < 6 || digits.length > 15) return null;
  return (plus ? '+' : '') + digits;
}

/**
 * The sms: link. "?&body=" is read correctly by both Android ("?body=") and
 * iOS ("&body="). Null if the number isn't usable.
 */
export function smsHref(tel: string, body: string): string | null {
  const number = cleanTel(tel);
  return number ? `sms:${number}?&body=${encodeURIComponent(body)}` : null;
}

interface ContactsManager {
  select(
    props: string[],
    options?: { multiple?: boolean }
  ): Promise<{ name?: string[]; tel?: string[] }[]>;
}

/** The phone's own contact picker (Chrome on Android); undefined where there isn't one. */
export function contactPicker(
  nav: Navigator = navigator
): ContactsManager | undefined {
  const contacts = (nav as Navigator & { contacts?: ContactsManager }).contacts;
  return contacts && typeof contacts.select === 'function'
    ? contacts
    : undefined;
}

/** Asks the person to choose one contact; null if they cancel or it has no number. */
export async function chooseContact(
  nav: Navigator = navigator
): Promise<{ name: string; tel: string } | null> {
  const picker = contactPicker(nav);
  if (!picker) return null;
  const [contact] = await picker.select(['name', 'tel'], { multiple: false });
  const tel = contact?.tel?.find((t) => cleanTel(t));
  if (!tel) return null;
  return {
    name: (contact.name?.[0] ?? '').trim().split(/\s+/)[0] || 'them',
    tel,
  };
}
