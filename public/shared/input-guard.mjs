const modifiers = ['Control', 'Alt', 'AltGraph', 'Meta', 'Shift'];

function stop(event) {
  event.preventDefault();
  event.stopImmediatePropagation();
}

function moveFocus(backwards) {
  const controls = [...document.querySelectorAll('a[href], button, [tabindex]')]
    .filter(element => element.tabIndex >= 0 && !element.disabled && element.getClientRects().length);
  const index = controls.indexOf(document.activeElement);
  const next = backwards ? (index <= 0 ? controls.length - 1 : index - 1) : (index + 1) % controls.length;
  controls[next]?.focus();
}

export function protectPlay() {
  const controller = new AbortController();
  const listen = (type, handler, options = {}) => {
    document.addEventListener(type, handler, { capture: true, signal: controller.signal, ...options });
  };
  document.documentElement.classList.add('play-protected');

  for (const type of ['contextmenu', 'auxclick', 'dragstart', 'selectstart']) listen(type, stop);
  for (const type of ['pointerdown', 'pointerup', 'mousedown', 'mouseup']) {
    listen(type, event => {
      if (event.button !== 0) stop(event);
    });
  }
  listen('pointermove', event => {
    if (event.buttons & ~1) stop(event);
  });
  listen('click', event => {
    if (event.button !== 0 || event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) stop(event);
  });
  listen('wheel', event => {
    if (event.ctrlKey || event.metaKey) event.preventDefault();
  }, { passive: false });

  for (const type of ['keydown', 'keyup']) {
    listen(type, event => {
      const { key } = event;
      if (key === 'Escape') {
        // The browser owns Escape in fullscreen. Further presses go home, then release protection.
        event.stopImmediatePropagation();
        if (type === 'keydown' && !event.repeat && !document.fullscreenElement) {
          if (window.location.pathname.startsWith('/games/')) window.location.assign('/');
          else {
            controller.abort();
            document.documentElement.classList.remove('play-protected');
          }
        }
        return;
      }
      const altGraphCharacter = Array.from(key).length === 1 && event.getModifierState?.('AltGraph');
      if (!modifiers.includes(key)
        && (event.metaKey || ((event.ctrlKey || event.altKey) && !altGraphCharacter))) {
        stop(event);
        return;
      }
      if (key === 'Tab') {
        event.preventDefault();
        if (type === 'keydown') moveFocus(event.shiftKey);
        return;
      }
      if ((key === 'Enter' || key === ' ') && event.target.closest?.('a, button, summary')) return;
      // Cancel browser defaults while allowing the games to react to ordinary keys.
      event.preventDefault();
    });
  }
}
