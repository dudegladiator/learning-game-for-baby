import { test } from 'node:test';
import assert from 'node:assert/strict';
import { protectPlay } from '../public/shared/input-guard.mjs';

const eventTypes = ['contextmenu', 'auxclick', 'dragstart', 'selectstart', 'pointerdown', 'pointerup',
  'mousedown', 'mouseup', 'pointermove', 'click', 'keydown', 'keyup', 'wheel'];

function page(t) {
  const previous = { document: globalThis.document, window: globalThis.window };
  const capture = new EventTarget();
  const bubble = new EventTarget();
  const received = [];
  const navigations = [];
  const classes = new Set();
  const document = {
    controls: [], fullscreenElement: null,
    documentElement: { classList: {
      add: token => classes.add(token), remove: token => classes.delete(token),
      contains: token => classes.has(token),
    } },
    addEventListener(type, listener, options) {
      const target = options === true || options?.capture ? capture : bubble;
      target.addEventListener(type, listener, options);
    },
    querySelectorAll() { return this.controls; },
  };
  const location = {
    pathname: '/games/night-sky/',
    assign(url) { navigations.push(url); },
    set href(url) { navigations.push(url); },
  };
  const element = (tagName, properties = {}) => {
    const node = {
      tagName: tagName.toUpperCase(), tabIndex: 0, disabled: false, hidden: false,
      offsetParent: {}, isConnected: true,
      getClientRects() { return this.hidden ? [] : [{}]; },
      matches(selector) {
        if (selector === ':disabled' || selector === '[disabled]') return this.disabled;
        return selector.split(',').some(part => part.trim().startsWith(tagName));
      },
      closest(selector) { return this.matches(selector) ? this : null; },
      focus() { document.activeElement = this; },
      ...properties,
    };
    return node;
  };
  document.body = element('body', { tabIndex: -1 });
  document.activeElement = document.body;
  globalThis.document = document;
  globalThis.window = { location };
  t.after(() => {
    for (const [name, value] of Object.entries(previous)) {
      if (value === undefined) delete globalThis[name];
      else globalThis[name] = value;
    }
  });
  // Gameplay listeners exist first, so only a capture listener can intercept them.
  for (const type of eventTypes) document.addEventListener(type, () => received.push(type));
  protectPlay();
  function fire(type, properties = {}) {
    const { target = document.body, ...details } = properties;
    const event = new Event(type, { bubbles: true, cancelable: true });
    Object.assign(event, {
      button: 0, buttons: 0, pointerType: 'mouse', key: '', repeat: false,
      ctrlKey: false, metaKey: false, altKey: false, shiftKey: false,
      getModifierState: () => false, ...details,
    });
    Object.defineProperty(event, 'target', { value: target });
    let stopped = false;
    for (const method of ['stopPropagation', 'stopImmediatePropagation']) {
      const original = event[method].bind(event);
      event[method] = () => { stopped = true; original(); };
    }
    const before = received.length;
    capture.dispatchEvent(event);
    if (!stopped) bubble.dispatchEvent(event);
    return { event, delivered: received.length > before };
  }
  return { document, location, navigations, element, fire };
}

function blocked(result) {
  assert.equal(result.event.defaultPrevented, true);
  assert.equal(result.delivered, false);
}

test('context menus, auxiliary clicks, dragging, and selection are intercepted before gameplay', t => {
  const { fire } = page(t);
  for (const type of ['contextmenu', 'auxclick', 'dragstart', 'selectstart']) blocked(fire(type));
});

test('secondary buttons are blocked while hover, primary movement, and touch remain usable', t => {
  const { fire } = page(t);
  for (const type of ['pointerdown', 'pointerup', 'mousedown', 'mouseup']) {
    for (const button of [1, 2]) blocked(fire(type, { button }));
    const primary = fire(type, { button: 0 });
    assert.equal(primary.event.defaultPrevented, false);
    assert.equal(primary.delivered, true);
  }
  for (const buttons of [2, 3, 4, 5]) blocked(fire('pointermove', { buttons }));
  for (const properties of [{ buttons: 0 }, { buttons: 1 }, { pointerType: 'touch', buttons: 1 }]) {
    const result = fire('pointermove', properties);
    assert.equal(result.event.defaultPrevented, false);
    assert.equal(result.delivered, true);
  }
});

test('modified clicks cannot open another tab but plain primary clicks still work', t => {
  const { fire, element } = page(t);
  const target = element('a');
  for (const modifier of ['ctrlKey', 'metaKey', 'altKey', 'shiftKey']) {
    blocked(fire('click', { target, [modifier]: true }));
  }
  const plain = fire('click', { target });
  assert.equal(plain.event.defaultPrevented, false);
  assert.equal(plain.delivered, true);
});

test('game keys lose browser defaults but still reach the game on press and release', t => {
  const { fire } = page(t);
  const keys = ['a', 'A', '1', '?', ' ', 'Enter', 'Backspace', 'ArrowLeft', 'F1', 'F12'];
  const modifiers = [{ key: 'Control', ctrlKey: true }, { key: 'Meta', metaKey: true },
    { key: 'Alt', altKey: true }, { key: 'Shift', shiftKey: true },
    { key: '@', ctrlKey: true, altKey: true, getModifierState: key => key === 'AltGraph' }];
  for (const type of ['keydown', 'keyup']) {
    for (const properties of [...keys.map(key => ({ key })), ...modifiers]) {
      const result = fire(type, properties);
      assert.equal(result.event.defaultPrevented, true, `${type}: ${properties.key}`);
      assert.equal(result.delivered, true, `${type}: ${properties.key}`);
    }
  }
});

test('shortcut chords never reach the games, including nonprintable AltGraph chords', t => {
  const { fire } = page(t);
  for (const type of ['keydown', 'keyup']) {
    for (const properties of [{ key: 'r', ctrlKey: true }, { key: 'w', metaKey: true },
      { key: 'ArrowLeft', altKey: true },
      { key: 'ArrowLeft', ctrlKey: true, altKey: true, getModifierState: () => true }]) {
      blocked(fire(type, properties));
    }
  }
});

test('Enter and Space preserve activation of links, buttons, and disclosure controls', t => {
  const { fire, element } = page(t);
  for (const tag of ['a', 'button', 'summary']) {
    const control = element(tag);
    for (const target of [control, { closest: selector => control.closest(selector) }]) {
      for (const type of ['keydown', 'keyup']) {
        for (const key of ['Enter', ' ']) {
          assert.equal(fire(type, { key, target }).event.defaultPrevented, false);
        }
      }
    }
  }
});

test('Escape exits a game once, never becomes a surprise, and preserves native fullscreen exit', t => {
  const { document, location, navigations, fire } = page(t);
  for (const properties of [{}, { repeat: true }]) {
    const result = fire('keydown', { key: 'Escape', ...properties });
    assert.equal(result.event.defaultPrevented, false);
    assert.equal(result.delivered, false);
  }
  const released = fire('keyup', { key: 'Escape' });
  assert.equal(released.event.defaultPrevented, false);
  assert.equal(released.delivered, false);
  assert.deepEqual(navigations, ['/']);
  assert.equal(fire('keydown', { key: 'a' }).event.defaultPrevented, true);
  document.fullscreenElement = {};
  const fullscreen = fire('keydown', { key: 'Escape' });
  assert.equal(fullscreen.event.defaultPrevented, false);
  assert.equal(fullscreen.delivered, false);
  assert.deepEqual(navigations, ['/']);
  document.fullscreenElement = null;
  location.pathname = '/';
  fire('keydown', { key: 'Escape' });
  assert.deepEqual(navigations, ['/']);
});

test('fresh Escape on the homepage releases keyboard and pointer protection for the parent', t => {
  const { document, location, navigations, fire } = page(t);
  location.pathname = '/';
  const protectedClass = document.documentElement.classList;
  assert.equal(protectedClass.contains('play-protected'), true);
  fire('keydown', { key: 'Escape', repeat: true });
  fire('keyup', { key: 'Escape' });
  assert.equal(protectedClass.contains('play-protected'), true);
  const exit = fire('keydown', { key: 'Escape' });
  assert.equal(exit.event.defaultPrevented, false);
  assert.equal(exit.delivered, false);
  assert.equal(protectedClass.contains('play-protected'), false);
  assert.deepEqual(navigations, []);
  for (const [type, properties] of [['keydown', { key: 'Tab' }], ['keydown', { key: 'r', ctrlKey: true }],
    ['keyup', { key: 'r', ctrlKey: true }], ['contextmenu', { button: 2 }]]) {
    const result = fire(type, properties);
    assert.equal(result.event.defaultPrevented, false);
    assert.equal(result.delivered, true);
  }
});

test('Tab stays inside visible enabled controls, wraps, and still reaches the game', t => {
  const { document, element, fire } = page(t);
  const first = element('a');
  const last = element('button');
  document.controls = [first, element('button', { disabled: true }),
    element('button', { hidden: true, offsetParent: null }), element('button', { tabIndex: -1 }), last];
  const forward = fire('keydown', { key: 'Tab' });
  assert.equal(forward.event.defaultPrevented, true);
  assert.equal(forward.delivered, true);
  assert.equal(document.activeElement, first);
  fire('keyup', { key: 'Tab' });
  assert.equal(document.activeElement, first);
  fire('keydown', { key: 'Tab', shiftKey: true });
  assert.equal(document.activeElement, last);
  fire('keydown', { key: 'Tab' });
  assert.equal(document.activeElement, first);
  document.activeElement = document.body;
  fire('keydown', { key: 'Tab', shiftKey: true });
  assert.equal(document.activeElement, last);
  document.controls = [];
  document.activeElement = document.body;
  assert.equal(fire('keydown', { key: 'Tab' }).event.defaultPrevented, true);
  assert.equal(document.activeElement, document.body);
});

test('Ctrl and Meta wheel zoom is canceled while ordinary scrolling is unchanged', t => {
  const { fire } = page(t);
  for (const modifier of ['ctrlKey', 'metaKey']) {
    assert.equal(fire('wheel', { [modifier]: true }).event.defaultPrevented, true);
  }
  assert.equal(fire('wheel').event.defaultPrevented, false);
});
