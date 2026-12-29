import { CONFIG } from './config/gameConfig.js';
import { Game } from './core/Game.js';
import { BootScene } from './game/scenes/BootScene.js';
import { MenuScene } from './game/scenes/MenuScene.js';
import { GameScene } from './game/scenes/GameScene.js';

/**
 * Точка входа: собирает игру, регистрирует сцены и запускает её.
 * Чтобы добавить сцену — создайте класс-наследник Scene и зарегистрируйте
 * его здесь (подробнее см. docs/ARCHITECTURE.md).
 */

/** Конфиг можно переопределить meta-тегом <meta name="algogol-api" content="...">. */
function resolveConfig() {
  const apiMeta = document.querySelector('meta[name="algogol-api"]');
  const apiBaseUrl = apiMeta?.content?.trim();

  if (!apiBaseUrl) {
    return CONFIG;
  }

  return {
    ...CONFIG,
    api: { ...CONFIG.api, baseUrl: apiBaseUrl },
  };
}

function bootstrap() {
  const canvas = document.getElementById('game-canvas');
  const uiRoot = document.getElementById('ui-root');

  if (!canvas || !uiRoot) {
    throw new Error('Не найдены #game-canvas или #ui-root в index.html');
  }

  const game = new Game({ canvas, uiRoot, config: resolveConfig() });

  game.scenes
    .register('boot', new BootScene(game))
    .register('menu', new MenuScene(game))
    .register('game', new GameScene(game));

  game.start().catch((error) => {
    console.error('[Algogol] Не удалось запустить игру:', error);
  });

  // Доступ для отладки из консоли браузера: __algogol.bus, __algogol.scenes и т. д.
  window.__algogol = game;
}

bootstrap();
