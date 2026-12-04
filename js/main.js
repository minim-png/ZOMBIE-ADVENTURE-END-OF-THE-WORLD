import { initMenu } from './ui/menu.js';
import { Game } from './game/engine.js';

const game = new Game();

initMenu((difficulty) => {
  game.start(difficulty);
});

document.addEventListener('game-exit', () => {
  window.scrollTo(0, 0);
});
