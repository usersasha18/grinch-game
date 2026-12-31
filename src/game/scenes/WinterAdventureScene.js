import { Scene } from '../../core/Scene.js';

/** Shows the browser adaptation of Winter Adventure in the site's game stage. */
export class WinterAdventureScene extends Scene {
  enter() {
    const stage = document.getElementById('game-stage');
    const placeholder = document.querySelector('[data-game-wait]');
    const host = document.querySelector('.winter-game');
    if (this.game.ui?.root) this.game.ui.root.hidden = true;
    if (placeholder) placeholder.hidden = true;
    if (stage) stage.hidden = false;
    if (host) host.hidden = false;
  }

  exit() {
    const stage = document.getElementById('game-stage');
    const placeholder = document.querySelector('[data-game-wait]');
    const host = document.querySelector('.winter-game');
    if (host) host.hidden = true;
    if (stage) stage.hidden = true;
    if (placeholder) placeholder.hidden = false;
    if (this.game.ui?.root) this.game.ui.root.hidden = false;
  }

  update() {}
  render() {}
}
