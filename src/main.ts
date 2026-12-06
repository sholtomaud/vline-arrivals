import './styles/global.css';
import { Router } from './core/router/router.ts';
import './components/nav-page/nav-page.ts';
import { listenForInstall } from './services/install.ts';
import { startRegion } from './services/region-setup.ts';

listenForInstall();
// Before anything is drawn: the region's clock and timetables.
startRegion();

const router = Router.getInstance();
router.notFound = 'not-found-page';
router.registerRoute({ path: '/', component: 'home-page' });
router.registerRoute({ path: '/settings', component: 'settings-page' });
router.registerRoute({ path: '/help', component: 'help-page' });
router.registerRoute({ path: '/security', component: 'safety-page' });
// The page's first address, already shared in places.
router.registerRoute({ path: '/safety', component: 'safety-page' });
router.start();

// Offline support (production builds only, so it never caches dev modules).
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  const firstVisit = !navigator.serviceWorker.controller;
  navigator.serviceWorker.register('sw.js');
  navigator.serviceWorker.ready.then(({ active }) => {
    // This load happened before the worker could cache it; hand it the URLs.
    if (firstVisit) {
      const loaded = performance.getEntriesByType('resource');
      active?.postMessage(loaded.map((entry) => entry.name));
    }
  });
}
