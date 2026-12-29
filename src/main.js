import { CONFIG } from './config/gameConfig.js';
import { Game } from './core/Game.js';
import { EVENTS } from './core/events.js';
import { BootScene } from './game/scenes/BootScene.js';
import { MenuScene } from './game/scenes/MenuScene.js';
import { GameScene } from './game/scenes/GameScene.js';
import { SettingsPanel } from './ui/SettingsPanel.js';
import { TabNavigation } from './ui/TabNavigation.js';
import { Toast } from './ui/Toast.js';

/**
 * Точка входа: собирает игру, вкладки сайта и настройки, затем запускает ядро.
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
  const tablist = document.getElementById('site-tabs');
  const settingsRoot = document.querySelector('[data-settings]');

  if (!canvas || !uiRoot || !tablist || !settingsRoot) {
    throw new Error(
      'В index.html не найдены обязательные элементы: #game-canvas, #ui-root, #site-tabs или [data-settings]'
    );
  }

  const game = new Game({ canvas, uiRoot, config: resolveConfig() });

  game.scenes
    .register('boot', new BootScene(game))
    .register('menu', new MenuScene(game))
    .register('game', new GameScene(game));

  // Сайт: вкладки, настройки, уведомления
  const toast = new Toast(document.querySelector('[data-toast]'));
  const settingsPanel = new SettingsPanel({
    root: settingsRoot,
    settings: game.settings,
    bus: game.bus,
    toast,
  });
  const tabs = new TabNavigation({ tablist, bus: game.bus }).init();

  document.querySelectorAll('[data-app-version]').forEach((element) => {
    element.textContent = game.config.game.version;
  });

  // Вкладки — это сайт, а игровой цикл и перехват клавиш нужны только когда
  // открыта вкладка «Игра» и запущена игровая сцена (сейчас ждём бэкенд).
  let activeTab = tabs.current;
  let activeScene = game.scenes.currentName;

  const syncGameState = ({ tabChanged = false } = {}) => {
    const onGameTab = activeTab === 'game';

    if (tabChanged) {
      if (onGameTab) {
        // Не снимаем паузу, если игрок сам открыл экран «Пауза»
        if (!game.ui.isVisible('pause')) {
          game.loop.resume();
        }
      } else {
        game.loop.pause();
      }
    }

    game.input.setEnabled(onGameTab && activeScene === 'game');
  };

  game.bus.on(EVENTS.TAB_CHANGED, ({ tab }) => {
    activeTab = tab;
    syncGameState({ tabChanged: true });
  });
  game.bus.on(EVENTS.SCENE_CHANGED, ({ name }) => {
    activeScene = name;
    syncGameState();
  });

  if (activeTab !== 'game') {
    game.loop.pause();
  }
  syncGameState();

  game.start().catch((error) => {
    console.error('[Algogol] Не удалось запустить игру:', error);
  });

  // Доступ для отладки из консоли браузера:
  // __algogol — ядро (bus, scenes, settings, api…), __algogolSite — вкладки и настройки.
  window.__algogol = game;
  window.__algogolSite = { tabs, settings: settingsPanel, toast };
}

bootstrap();
