/**
 * Pictograms, drawn on a 24-unit grid in currentColor. Decorative: the text
 * next to them always says the same thing, so they are hidden from screen
 * readers.
 */
const svg = (body: string, cls = 'icon') =>
  `<svg class="${cls}" viewBox="0 0 24 24" width="24" height="24" aria-hidden="true" focusable="false">${body}</svg>`;

export const icons = {
  train: svg(
    '<rect x="5" y="2.5" width="14" height="15" rx="3.5" fill="currentColor"/>' +
      '<rect x="7.5" y="5" width="9" height="5" rx="1" fill="var(--icon-cut, #fff)"/>' +
      '<circle cx="8.8" cy="13.6" r="1.3" fill="var(--icon-cut, #fff)"/><circle cx="15.2" cy="13.6" r="1.3" fill="var(--icon-cut, #fff)"/>' +
      '<path d="M8 18.5 5.5 22M16 18.5l2.5 3.5" stroke="currentColor" stroke-width="2" stroke-linecap="round" fill="none"/>'
  ),
  coach: svg(
    '<rect x="2" y="4" width="20" height="13" rx="3" fill="currentColor"/>' +
      '<rect x="4.5" y="6.5" width="10" height="4.5" rx="1" fill="var(--icon-cut, #fff)"/>' +
      '<rect x="16" y="6.5" width="3.5" height="7" rx="1" fill="var(--icon-cut, #fff)"/>' +
      '<circle cx="7" cy="18.5" r="2" fill="currentColor"/><circle cx="17" cy="18.5" r="2" fill="currentColor"/>'
  ),
  tram: svg(
    '<path d="M9 2.5h6M12 2.5v3" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" fill="none"/>' +
      '<rect x="6" y="5.5" width="12" height="12.5" rx="2.5" fill="currentColor"/>' +
      '<rect x="8" y="7.5" width="8" height="4.5" rx="1" fill="var(--icon-cut, #fff)"/>' +
      '<circle cx="9.3" cy="15" r="1.1" fill="var(--icon-cut, #fff)"/><circle cx="14.7" cy="15" r="1.1" fill="var(--icon-cut, #fff)"/>' +
      '<path d="M8.5 18.5 7 21.5M15.5 18.5l1.5 3" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" fill="none"/>'
  ),
  ferry: svg(
    '<path d="M8 5h8l1 4H7Z" fill="currentColor"/>' +
      '<path d="M3 11h18l-2.5 6h-13Z" fill="currentColor"/>' +
      '<path d="M2.5 20.5c1.6 0 1.6-1 3.2-1s1.6 1 3.2 1 1.6-1 3.1-1 1.6 1 3.2 1 1.6-1 3.2-1 1.6 1 3.1 1" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" fill="none"/>'
  ),
  walk: svg(
    '<circle cx="13" cy="4" r="2" fill="currentColor"/>' +
      '<path d="M11 8.5 8 11v3.5M11 8.5l2.5 1 2 3 3 .5M11 8.5l-.5 6 3 3 1 4M10.5 14.5 8.5 18l-3 3" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" fill="none"/>'
  ),
  swap: svg(
    '<path d="M8 4v15M8 4 4.5 7.5M8 4l3.5 3.5M16 20V5M16 20l-3.5-3.5M16 20l3.5-3.5" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" fill="none"/>'
  ),
  message: svg(
    '<path d="M4 5h16a1.5 1.5 0 0 1 1.5 1.5v9A1.5 1.5 0 0 1 20 17H10l-5 4v-4H4a1.5 1.5 0 0 1-1.5-1.5v-9A1.5 1.5 0 0 1 4 5Z" fill="currentColor"/>'
  ),
  share: svg(
    '<path d="M12 3v12M12 3 8 7M12 3l4 4M6 11H5v9h14v-9h-1" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" fill="none"/>'
  ),
  settings: svg(
    '<path d="M12 8.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7Zm8.5 3.5-.1-1.2 2-1.6-2-3.4-2.4.8a8 8 0 0 0-2-1.2L15.5 3h-4l-.5 2.4a8 8 0 0 0-2 1.2l-2.4-.8-2 3.4 2 1.6a8 8 0 0 0 0 2.4l-2 1.6 2 3.4 2.4-.8a8 8 0 0 0 2 1.2l.5 2.4h4l.5-2.4a8 8 0 0 0 2-1.2l2.4.8 2-3.4-2-1.6c.1-.4.1-.8.1-1.2Z" fill="currentColor"/>'
  ),
  star: svg(
    '<path d="m12 3 2.7 5.6 6.1.8-4.5 4.2 1.1 6.1L12 16.8l-5.4 2.9 1.1-6.1-4.5-4.2 6.1-.8Z" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" fill="var(--star-fill, none)"/>'
  ),
  back: svg(
    '<path d="M15 5 8 12l7 7" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" fill="none"/>'
  ),
};

/** Each GTFS mode's pictogram (rail-like modes as a train, road ones as a coach). */
export const modeIcon = (mode: string) => {
  switch (mode.toUpperCase()) {
    case 'COACH':
    case 'BUS':
      return icons.coach;
    case 'TRAM':
    case 'LIGHT_RAIL':
    case 'CABLE_CAR':
      return icons.tram;
    case 'FERRY':
      return icons.ferry;
    case 'WALK':
      return icons.walk;
    default:
      return icons.train;
  }
};
