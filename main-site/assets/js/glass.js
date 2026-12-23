// What is liquid glass here: the header, its drawer, the dashboard drawer,
// the sheets, the suggestions and the dialogs. Cards are content and stay plain.

import { startGlass } from './glass-page.js';

startGlass({
  lens: [
    { select: '.site-header', under: true }, // its drawer hangs inside it
    '.site-nav',
    '.admin-sidebar',
    '.filter-panel',
    '.suggestions',
    '.annotate-panel',
    '.feature-explainer',
    '.modal',
    '.apply-dialog-inner',
  ],
});
