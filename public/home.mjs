import { games } from './games/catalogue.mjs';
import { protectPlay } from './shared/input-guard.mjs';

protectPlay();

export function renderGames(container, emptyState, entries) {
  container.replaceChildren();
  container.hidden = entries.length === 0;
  emptyState.hidden = entries.length !== 0;
  for (const game of entries) {
    const card = document.createElement('a');
    card.className = 'game-card';
    card.href = game.url;
    const icon = document.createElement('span');
    icon.className = 'game-icon';
    icon.setAttribute('aria-hidden', 'true');
    icon.textContent = game.icon;
    icon.style.backgroundColor = game.color;
    const name = document.createElement('span');
    name.className = 'game-name';
    name.textContent = game.name;
    card.append(icon, name);
    container.append(card);
  }
}

renderGames(document.querySelector('#game-grid'), document.querySelector('#empty-state'), games);
