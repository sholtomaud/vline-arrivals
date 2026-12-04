/**
 * "Install this app": Chrome/Edge/Samsung Internet fire beforeinstallprompt,
 * which is kept here (it can arrive before any component exists) so a button
 * can show the browser's own install dialog later. iOS Safari has no such
 * event; there the person adds the app with Share → Add to Home Screen.
 */
import { Store } from '../core/store.ts';

interface InstallPromptEvent extends Event {
  prompt(): Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

export type InstallMode = 'installed' | 'prompt' | 'ios' | 'none';

const standalone = () =>
  matchMedia('(display-mode: standalone)').matches ||
  (navigator as Navigator & { standalone?: boolean }).standalone === true;

const isIos = () =>
  /iphone|ipad|ipod/i.test(navigator.userAgent) ||
  (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

let deferred: InstallPromptEvent | null = null;

export const installStore = new Store<{ mode: InstallMode }>({
  mode: standalone() ? 'installed' : isIos() ? 'ios' : 'none',
});

export function listenForInstall() {
  addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault();
    deferred = event as InstallPromptEvent;
    installStore.setState({ mode: 'prompt' });
  });
  addEventListener('appinstalled', () => {
    deferred = null;
    installStore.setState({ mode: 'installed' });
  });
}

export async function promptInstall(): Promise<boolean> {
  if (!deferred) return false;
  await deferred.prompt();
  const { outcome } = await deferred.userChoice;
  deferred = null;
  installStore.setState({
    mode: outcome === 'accepted' ? 'installed' : 'none',
  });
  return outcome === 'accepted';
}
