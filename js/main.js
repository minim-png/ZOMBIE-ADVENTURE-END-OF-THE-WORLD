import { initMenu } from './ui/menu.js';
import { Game } from './game/engine.js';

const game = new Game();
window.__game = game;

initMenu((difficulty) => {
  game.start(difficulty);
});

document.addEventListener('game-exit', () => {
  window.scrollTo(0, 0);
});
