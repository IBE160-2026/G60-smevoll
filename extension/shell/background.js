// Service worker entry. Every Chrome listener is registered synchronously at the
// top level, and only static imports are used (Conventions: Listeners).
import { focusApp } from './effects.js';

chrome.action.onClicked.addListener(() => {
  focusApp();
});
