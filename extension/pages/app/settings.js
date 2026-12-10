// Innstillinger view (Story 4.1, FR-2; Story 4.2, FR-5/FR-6; Story 4.3, FR-3; UX-DR19/22/24): pure markup helpers
// plus a DOM binder.
// The view keeps no copy of the settings beyond the latest snapshot and never writes storage (AD-1): each
// committed field, chosen timer display or toggled sound switch sends updateSettings and «Lagret» shows on
// { ok: true }. The demo controls send setDemoMode / resetDemo and show no «Lagret»: the badge and city are the feedback.
// A rejected length shows an inline message; a display choice or switch that was not saved shows the stored value
// again. Fixed order: length fields, the timer display radios, the two sound switches, and last «For presentasjon»
// (Story 5.2: the «Demomodus» switch and «Nullstill demobyen», usable only in idle).
import { INTENTS, REASONS } from '../../shared/messages.js';

export const SAVED_MS = 2000;

export const LENGTH_FIELDS = Object.freeze([
  Object.freeze({ key: 'lengthMin', label: 'Øktlengde', min: 10, max: 240 }),
  Object.freeze({ key: 'breakMin', label: 'Pauselengde', min: 1, max: 60 }),
]);

// The timer display choices (Story 4.3): native radios in one group, each sending its value.
export const TIMER_DISPLAYS = Object.freeze([
  Object.freeze({ value: 'corner', label: 'Hjørne' }),
  Object.freeze({ value: 'fullscreen', label: 'Fullskjerm' }),
  Object.freeze({ value: 'hidden', label: 'Skjult' }),
]);

// The sound switches (Story 4.2): native checkboxes with role="switch", each sending its boolean.
export const SOUND_SWITCHES = Object.freeze([
  Object.freeze({ key: 'sound', label: 'Lyd når økta eller pausen er ferdig' }),
  Object.freeze({ key: 'warningSound', label: 'Lyd når varselvinduet vises' }),
]);

// «For presentasjon» (Story 5.2, FR-19, FR-21, UX-DR20): the explanation above the switch, and the reason
// shown next to both controls while a session, break or choice is in progress.
export const DEMO_TEXT =
  'I demomodus teller 1 sekund som 1 minutt. Demomodus bruker en egen demoby. Når du slår den av, får du den vanlige byen og dagene på rad tilbake som de var.';
export const DEMO_LOCKED = 'Kan endres når ingen økt eller pause pågår.';

// The inline message for a rejected value of this field.
export function errorText(field) {
  return `Velg et helt tall fra ${field.min} til ${field.max}.`;
}

// The payload value for the field's text: plain digits with an optional decimal part become a number
// («45» → 45, «12,5» → 12.5, rejected as outOfRange); anything else, including an empty field and number
// spellings such as «1e2», becomes '' (rejected as invalidPayload). Chrome usually reports text it cannot
// parse as a number as an empty value already.
const PLAIN_NUMBER = /^\d+([.,]\d+)?$/;

export function parseMinutes(text) {
  const trimmed = String(text ?? '').trim();
  return PLAIN_NUMBER.test(trimmed) ? Number(trimmed.replace(',', '.')) : '';
}

const ids = (key) => ({
  input: `settings-${key}`,
  unit: `settings-${key}-unit`,
  message: `settings-${key}-message`,
});

function fieldHtml(field) {
  const id = ids(field.key);
  return [
    '<div class="settings-field">',
    `<label class="settings-label" for="${id.input}">${field.label}</label>`,
    '<div class="settings-entry">',
    `<input id="${id.input}" class="settings-input" data-field="${field.key}" type="number" inputmode="numeric" min="${field.min}" max="${field.max}" step="1" autocomplete="off" aria-describedby="${id.unit} ${id.message}">`,
    `<span id="${id.unit}" class="settings-unit">min</span>`,
    `<span class="settings-saved" data-saved="${field.key}" role="status"></span>`,
    '</div>',
    `<p id="${id.message}" class="settings-message" data-message="${field.key}" aria-live="polite"></p>`,
    '</div>',
  ].join('');
}

function switchHtml(item) {
  const id = `settings-${item.key}`;
  return [
    '<div class="settings-switch-row">',
    `<input id="${id}" class="settings-switch" data-switch="${item.key}" type="checkbox" role="switch" aria-describedby="${id}-saved" disabled>`,
    `<label class="settings-switch-label" for="${id}">${item.label}</label>`,
    `<span id="${id}-saved" class="settings-saved" data-saved="${item.key}" role="status"></span>`,
    '</div>',
  ].join('');
}

function radioHtml(item) {
  const id = `settings-timerDisplay-${item.value}`;
  return [
    '<div class="settings-radio-row">',
    `<input id="${id}" class="settings-radio" data-display="${item.value}" type="radio" name="timerDisplay" value="${item.value}" disabled>`,
    `<label class="settings-radio-label" for="${id}">${item.label}</label>`,
    '</div>',
  ].join('');
}

export function viewHtml() {
  return [
    '<section class="panel settings-panel" aria-labelledby="settings-title">',
    '<h1 id="settings-title" class="t-headline">Innstillinger</h1>',
    '<div class="settings-group" role="group" aria-labelledby="settings-lengths-title" aria-describedby="settings-lengths-note">',
    '<h2 id="settings-lengths-title" class="t-title settings-group-title">Lengde</h2>',
    '<p id="settings-lengths-note" class="settings-note">Endringer gjelder fra neste økt eller pause.</p>',
    ...LENGTH_FIELDS.map(fieldHtml),
    '</div>',
    '<fieldset class="settings-group settings-radios" aria-describedby="settings-timerDisplay-saved">',
    '<legend class="t-title settings-group-title">Tidtaker under økta</legend>',
    ...TIMER_DISPLAYS.map(radioHtml),
    '<span id="settings-timerDisplay-saved" class="settings-saved" data-saved="timerDisplay" role="status"></span>',
    '</fieldset>',
    '<div class="settings-group" role="group" aria-labelledby="settings-sounds-title">',
    '<h2 id="settings-sounds-title" class="t-title settings-group-title">Lyd</h2>',
    ...SOUND_SWITCHES.map(switchHtml),
    '</div>',
    '<div class="settings-group settings-demo" role="group" aria-labelledby="settings-demo-title">',
    '<h2 id="settings-demo-title" class="t-title settings-group-title">For presentasjon</h2>',
    `<p id="settings-demo-text" class="settings-demo-text">${DEMO_TEXT}</p>`,
    '<div class="settings-switch-row">',
    '<input id="settings-demoMode" class="settings-switch" data-demo-switch type="checkbox" role="switch" aria-describedby="settings-demo-text settings-demo-reason" disabled>',
    '<label class="settings-switch-label" for="settings-demoMode">Demomodus</label>',
    '</div>',
    '<p id="settings-demo-reason" class="settings-demo-reason" data-demo-reason></p>',
    '<button type="button" class="btn btn-secondary settings-demo-reset" data-demo-reset aria-describedby="settings-demo-reason" disabled hidden>Nullstill demobyen</button>',
    '</div>',
    '</section>',
  ].join('');
}

// Binds the view to root. Returns (snapshot) => void for app.js's views list.
export function createSettingsView({
  root,
  doc,
  send,
  setTimer = (fn, ms) => setTimeout(fn, ms),
  clearTimer = (id) => clearTimeout(id),
  log = console.error,
}) {
  root.innerHTML = viewHtml();
  let latest = null;

  // «Lagret» next to one control for SAVED_MS. A second «Lagret» within the 2 s keeps the text (and is not
  // announced again).
  function savedIndicator(saved) {
    let timer = null;
    return {
      show() {
        if (timer !== null) clearTimer(timer);
        saved.textContent = 'Lagret';
        timer = setTimer(() => {
          timer = null;
          saved.textContent = '';
        }, SAVED_MS);
      },
      hide() {
        if (timer !== null) clearTimer(timer);
        timer = null;
        saved.textContent = '';
      },
    };
  }

  const bindings = LENGTH_FIELDS.map((field) => {
    const input = root.querySelector(`[data-field="${field.key}"]`);
    const saved = root.querySelector(`[data-saved="${field.key}"]`);
    const message = root.querySelector(`[data-message="${field.key}"]`);
    const b = { field, input, message, seq: 0, committed: null, accepted: null, pending: false };
    const { show: showSaved, hide: hideSaved } = savedIndicator(saved);

    const stored = () => {
      const value = latest?.settings?.[field.key];
      return Number.isFinite(value) ? String(value) : '';
    };
    const focused = () => doc.activeElement === input;
    // Shows the stored value; before the first snapshot there is nothing to show yet.
    const restore = () => {
      if (latest === null) return;
      input.value = stored();
      b.committed = input.value;
      b.accepted = null;
    };

    function showError(text) {
      message.textContent = text;
      if (text) input.setAttribute('aria-invalid', 'true');
      else input.removeAttribute('aria-invalid');
    }

    async function commit() {
      if (input.value === b.committed) return;
      b.committed = input.value;
      const seq = ++b.seq;
      let reply;
      b.pending = true;
      try {
        reply = await send({ type: INTENTS.updateSettings, [field.key]: parseMinutes(input.value) });
      } catch (error) {
        log('Focus App: updateSettings failed', error);
      }
      if (seq === b.seq) b.pending = false;
      // A later change is on its way: its reply decides what shows.
      if (seq !== b.seq) return;
      if (reply?.ok === true) {
        b.accepted = b.committed;
        showError('');
        showSaved();
        return;
      }
      hideSaved();
      if (reply?.reason === REASONS.outOfRange || reply?.reason === REASONS.invalidPayload) {
        showError(errorText(field));
      } else {
        // Not saved for another reason: the same text may be committed again.
        b.committed = null;
        log('Focus App: updateSettings was not accepted', reply);
      }
      if (!focused()) restore();
    }

    input.addEventListener('change', () => {
      commit();
    });
    input.addEventListener('keydown', (event) => {
      if (event.key === 'Enter') commit();
    });
    // Leaving the field shows the stored value again: the last valid value after a rejection or a failed
    // send, and any change from another tab that arrived while the field had focus. The message stays until
    // the next accepted change. While a change is pending its reply decides instead; a just-accepted value
    // stays while its snapshot is on the way.
    input.addEventListener('blur', () => {
      if (b.pending) return;
      if (b.accepted !== null && input.value === b.accepted && stored() !== input.value) return;
      restore();
    });

    b.render = () => {
      if (!focused()) restore();
      // The accepted value has arrived: from now on a differing stored value is a newer change.
      else if (stored() === b.accepted) b.accepted = null;
    };
    return b;
  });

  // Sound switches (Story 4.2): each change sends the boolean at once. While a change is on its way the
  // snapshot does not move the switch; a failed or rejected change shows the stored value again. A switch
  // cannot hold an invalid value, so there is no inline message. The switches stay disabled until the first
  // snapshot, so they never show or send a value that is not the stored one.
  const switches = SOUND_SWITCHES.map((item) => {
    const input = root.querySelector(`[data-switch="${item.key}"]`);
    const { show: showSaved, hide: hideSaved } = savedIndicator(root.querySelector(`[data-saved="${item.key}"]`));
    let seq = 0;
    let pending = false;
    const restore = () => {
      const value = latest?.settings?.[item.key];
      if (typeof value === 'boolean') input.checked = value;
    };

    input.addEventListener('change', async () => {
      const mine = ++seq;
      pending = true;
      let reply;
      let failed = false;
      try {
        reply = await send({ type: INTENTS.updateSettings, [item.key]: input.checked === true });
      } catch (error) {
        failed = true;
        log('Focus App: updateSettings failed', error);
      }
      // A later change is on its way: its reply decides what shows.
      if (mine !== seq) return;
      pending = false;
      if (reply?.ok === true) {
        showSaved();
        return;
      }
      hideSaved();
      if (!failed) log('Focus App: updateSettings was not accepted', reply);
      restore();
    });

    return {
      render() {
        if (latest !== null) input.removeAttribute('disabled');
        if (!pending) restore();
      },
    };
  });

  // Timer display (Story 4.3): the same rules as a switch, for the whole radio group. Native radios move the
  // choice with the arrow keys and fire change on the newly checked one.
  const radios = TIMER_DISPLAYS.map((item) => ({ value: item.value, input: root.querySelector(`[data-display="${item.value}"]`) }));
  const display = (() => {
    const { show: showSaved, hide: hideSaved } = savedIndicator(root.querySelector('[data-saved="timerDisplay"]'));
    let seq = 0;
    let pending = false;
    const restore = () => {
      const value = latest?.settings?.timerDisplay;
      if (!TIMER_DISPLAYS.some((item) => item.value === value)) return;
      for (const { value: own, input } of radios) input.checked = own === value;
    };

    for (const { value, input } of radios) {
      input.addEventListener('change', async () => {
        if (input.checked !== true) return;
        const mine = ++seq;
        pending = true;
        let reply;
        let failed = false;
        try {
          reply = await send({ type: INTENTS.updateSettings, timerDisplay: value });
        } catch (error) {
          failed = true;
          log('Focus App: updateSettings failed', error);
        }
        if (mine !== seq) return;
        pending = false;
        if (reply?.ok === true) {
          showSaved();
          return;
        }
        hideSaved();
        if (!failed) log('Focus App: updateSettings was not accepted', reply);
        restore();
      });
    }

    return {
      render() {
        if (latest !== null) for (const { input } of radios) input.removeAttribute('disabled');
        if (!pending) restore();
      },
    };
  })();

  // «For presentasjon» (Story 5.2): the switch sends setDemoMode at once and the button resetDemo, both with no
  // confirmation and only in idle. The page never writes activeMode itself (AD-1): the switch follows the stored
  // mode, except while its own change is on its way. Anything but { ok: true } (a stale click gets wrongPhase)
  // shows the stored mode again with no dialog; only unexpected replies are logged.
  const demo = (() => {
    const input = root.querySelector('[data-demo-switch]');
    const reason = root.querySelector('[data-demo-reason]');
    const reset = root.querySelector('[data-demo-reset]');
    let seq = 0;
    let pending = false;
    const storedMode = () => (latest?.activeMode === 'demo' ? 'demo' : 'real');
    const idle = () => latest?.phase === 'idle';
    const setDisabled = (el, disabled) => {
      if (disabled) el.setAttribute('disabled', '');
      else el.removeAttribute('disabled');
    };
    const restore = () => {
      if (latest !== null) input.checked = storedMode() === 'demo';
    };
    const logUnexpected = (what, reply) => {
      if (reply?.reason !== REASONS.wrongPhase) log(`Focus App: ${what} was not accepted`, reply);
    };

    async function commit() {
      const mine = ++seq;
      pending = true;
      let reply;
      let failed = false;
      try {
        reply = await send({ type: INTENTS.setDemoMode, mode: input.checked === true ? 'demo' : 'real' });
      } catch (error) {
        failed = true;
        log('Focus App: setDemoMode failed', error);
      }
      // A later change is on its way: its reply decides what shows.
      if (mine !== seq) return;
      pending = false;
      if (reply?.ok === true) return;
      if (!failed) logUnexpected('setDemoMode', reply);
      restore();
    }

    input.addEventListener('change', () => {
      commit();
    });
    // Space toggles a checkbox natively; Enter does the same here (UX-DR24), with one send.
    input.addEventListener('keydown', (event) => {
      if (event.key !== 'Enter' || event.repeat || input.hasAttribute('disabled')) return;
      event.preventDefault?.();
      input.checked = !input.checked;
      commit();
    });

    reset.addEventListener('click', async () => {
      if (reset.hasAttribute('disabled')) return;
      let reply;
      try {
        reply = await send({ type: INTENTS.resetDemo });
      } catch (error) {
        log('Focus App: resetDemo failed', error);
        return;
      }
      if (reply?.ok !== true) logUnexpected('resetDemo', reply);
    });

    return {
      render() {
        if (latest === null) return;
        const locked = !idle();
        setDisabled(input, locked);
        setDisabled(reset, locked);
        reset.hidden = storedMode() !== 'demo';
        const text = locked ? DEMO_LOCKED : '';
        if (reason.textContent !== text) reason.textContent = text;
        if (!pending) restore();
      },
    };
  })();

  return function settingsView(snapshot) {
    latest = snapshot;
    for (const b of bindings) b.render();
    display.render();
    for (const s of switches) s.render();
    demo.render();
  };
}
