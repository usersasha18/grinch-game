import { Scene } from '../../core/Scene.js';
import { EVENTS } from '../../core/events.js';
import { randomRange } from '../../utils/math.js';
import { Player } from '../entities/Player.js';
import { Target } from '../entities/Target.js';
import { GameState } from '../state/GameState.js';

const TARGETS_ON_FIELD = 4;
const TARGET_POINTS = 10;
const FIELD_MARGIN = 60;

/**
 * Игровая сцена (заглушка-песочница): игрок двигается по полю и собирает цели.
 * Нужна, чтобы каркас был живым и проверял связку
 * ввод → update → состояние → события → HUD → пауза.
 * Реальный геймплей заменит её целиком.
 */
export class GameScene extends Scene {
  #unsubscribe = [];
  #state = null;
  #player = null;
  #targets = [];

  enter() {
    const { width, height } = this.game.config.viewport;
    const { bus, ui } = this.game;

    this.#state = new GameState(bus);
    this.#state.reset();

    this.#player = new Player({ x: width / 2, y: height / 2 });
    this.#targets = Array.from({ length: TARGETS_ON_FIELD }, () => this.#createTarget());

    ui.show('hud');
    ui.setText('score', this.#state.score);

    this.#unsubscribe.push(
      bus.on(EVENTS.UI_ACTION, ({ action }) => {
        if (action === 'pause') {
          this.#pause();
        } else if (action === 'resume') {
          this.#resume();
        } else if (action === 'to-menu') {
          this.game.loop.resume();
          this.game.scenes.goTo('menu');
        }
      }),
      bus.on(EVENTS.INPUT_ACTION, ({ action }) => {
        if (action === 'pause') {
          this.#togglePause();
        }
      }),
      bus.on(EVENTS.GAME_SCORE_CHANGED, ({ score }) => {
        ui.setText('score', score);
      })
    );
  }

  exit() {
    this.#unsubscribe.forEach((off) => off());
    this.#unsubscribe = [];
    this.game.loop.resume();
    this.#targets = [];
    this.#player = null;
  }

  update(dt) {
    const { width, height } = this.game.config.viewport;

    this.#player.update(dt, this.game.input, width, height);

    const collected = this.#targets.filter((target) => target.overlaps(this.#player));
    for (const target of collected) {
      const index = this.#targets.indexOf(target);
      if (index !== -1) {
        this.#targets.splice(index, 1);
      }
      this.#targets.push(this.#createTarget());
      this.#state.addScore(target.points);
    }
  }

  render() {
    const { ctx } = this.game.renderer;

    for (const target of this.#targets) {
      target.render(ctx);
    }
    this.#player.render(ctx);
  }

  #createTarget() {
    const { width, height } = this.game.config.viewport;
    return new Target({
      x: randomRange(FIELD_MARGIN, width - FIELD_MARGIN),
      y: randomRange(FIELD_MARGIN, height - FIELD_MARGIN),
      points: TARGET_POINTS,
    });
  }

  #togglePause() {
    if (this.game.loop.paused) {
      this.#resume();
    } else {
      this.#pause();
    }
  }

  #pause() {
    if (this.game.loop.paused) return;
    this.game.loop.pause();
    this.game.ui.show('pause');
  }

  #resume() {
    if (!this.game.loop.paused) return;
    this.game.loop.resume();
    this.game.ui.show('hud');
  }
}
