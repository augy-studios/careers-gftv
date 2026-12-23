// What is liquid glass here: the header and its two menus, the sidebar while
// it is a drawer, and the dialogs. The pages themselves stay plain.

import { startGlass } from './glass-page.js';

startGlass({
  lens: [
    { select: '.docs-header', under: true }, // its menus hang inside it
    '.docs-search-results',
    '.docs-account-menu',
    '.docs-sidebar',
    '.modal',
  ],
});
