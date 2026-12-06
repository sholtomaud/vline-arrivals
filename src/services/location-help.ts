/**
 * What to say when the browser refuses location, by phone: the app only asks
 * when you tap "Use my location" or "Follow by GPS", so a refusal is a
 * setting, and the message says where it is. No DOM here, so it is unit-tested.
 */
const OFF = 'Location is turned off for this site.';

export function locationRefused(userAgent: string): string {
  if (/iPhone|iPad|iPod/.test(userAgent))
    return `${OFF} On iPhone: Settings › Apps › Safari › Location, choose Ask or Allow (and Settings › Privacy & Security › Location Services must be on for Safari Websites). Then try again.`;
  if (/Android/.test(userAgent))
    return `${OFF} In Chrome, tap the icon left of the address, then Permissions › Location, and allow it. Then try again.`;
  return `${OFF} Allow it in your browser's settings for this site, then try again.`;
}
