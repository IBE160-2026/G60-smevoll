// Focus App tab entry. Each view is a function (snapshot) => void that draws from the full storage snapshot.
// Stories 1.5 (HUD) and 1.6 (island) add their views here.
import { subscribe } from '../shared/snapshot.js';

const views = [];

subscribe((snapshot) => {
  for (const view of views) {
    try {
      view(snapshot);
    } catch (error) {
      console.error('Focus App: view failed', error);
    }
  }
});
