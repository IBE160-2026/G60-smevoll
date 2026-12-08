// Focus App tab entry. Each view is a function (snapshot) => void that draws from the full storage snapshot.
// Story 1.6 (island) adds its view here.
import { subscribe, everySecond } from '../shared/snapshot.js';
import { createHudView } from './hud.js';

// Sends an intent to the shell. Replies are ignored (the next snapshot redraws); failures are only logged.
async function send(message) {
  try {
    await chrome.runtime.sendMessage(message);
  } catch (error) {
    console.error('Focus App: could not send intent', error);
  }
}

const views = [
  createHudView({ root: document.getElementById('hud'), doc: document, send, everySecond }),
];

subscribe((snapshot) => {
  for (const view of views) {
    try {
      view(snapshot);
    } catch (error) {
      console.error('Focus App: view failed', error);
    }
  }
});
