import { EVENTS } from '../core/events.js';

const SAVE_STATUS_DEFAULT = 'Изменения сохраняются автоматически';

const QUALITY_HINTS = Object.freeze({
  high: 'Максимальная чёткость: на экранах высокой плотности холст рисуется с удвоенным числом пикселей.',
  medium: 'Баланс чёткости и нагрузки: плотность пикселей до ×1.5.',
  low: 'Экономный режим: плотность ×1 — меньше нагрузки на слабое устройство.',
});

/**
 * Контроллер вкладки «Настройки».
 *
 * Связывает элементы формы в index.html с SettingsManager:
 *   [data-setting="sound"]        — переключатель «Звук в игре» (чекбокс);
 *   [data-setting="volume"]       — ползунок громкости 0..100;
 *   [data-setting="quality"]      — радиокнопки качества (high | medium | low);
 *   [data-setting="reduce-motion"]— переключатель «Уменьшить движение»;
 *   [data-action="reset-settings"]— кнопка сброса;
 *   [data-ui="..."]               — тексты: volume-value, sound-hint, quality-hint, save-state.
 *
 * Сохранение автоматическое: SettingsManager пишет значения в Storage.
 * Уменьшение движения применяется атрибутом <html data-reduce-motion="true">.
 */
export class SettingsPanel {
  #saveTimer = 0;
  #unsubscribe = null;

  /**
   * @param {object} options
   * @param {HTMLElement} options.root контейнер настроек [data-settings]
   * @param {import('../core/SettingsManager.js').SettingsManager} options.settings
   * @param {import('../core/EventBus.js').EventBus} [options.bus]
   * @param {import('./Toast.js').Toast} [options.toast]
   */
  constructor({ root, settings, bus = null, toast = null }) {
    this.root = root;
    this.settings = settings;
    this.bus = bus;
    this.toast = toast;

    this.soundInput = root.querySelector('[data-setting="sound"]');
    this.volumeInput = root.querySelector('[data-setting="volume"]');
    this.qualityInputs = [...root.querySelectorAll('[data-setting="quality"]')];
    this.reduceMotionInput = root.querySelector('[data-setting="reduce-motion"]');
    this.resetButton = root.querySelector('[data-action="reset-settings"]');

    this.volumeOutput = root.querySelector('[data-ui="volume-value"]');
    this.soundHint = root.querySelector('[data-ui="sound-hint"]');
    this.qualityHint = root.querySelector('[data-ui="quality-hint"]');
    this.saveState = root.querySelector('[data-ui="save-state"]');
    this.saveStatus = this.saveState?.closest('.settings__status') ?? null;

    this.#bind();

    if (this.bus) {
      this.#unsubscribe = this.bus.on(EVENTS.SETTINGS_CHANGED, () => {
        this.#render();
      });
    }

    this.#render();
  }

  /** Отписаться от событий (например, при размонтировании/в тестах). */
  dispose() {
    this.#unsubscribe?.();
    this.#unsubscribe = null;
    window.clearTimeout(this.#saveTimer);
  }

  #bind() {
    this.soundInput?.addEventListener('change', () => {
      // Чекбокс «Звук в игре»: включён = muted: false
      this.settings.setMuted(!this.soundInput.checked);
      this.#markSaved();
    });

    this.volumeInput?.addEventListener('input', () => {
      this.settings.setVolume(Number(this.volumeInput.value) / 100);
      this.#markSaved();
    });

    for (const input of this.qualityInputs) {
      input.addEventListener('change', () => {
        if (!input.checked) return;
        this.settings.setQuality(input.value);
        this.#markSaved();
      });
    }

    this.reduceMotionInput?.addEventListener('change', () => {
      this.settings.setReduceMotion(this.reduceMotionInput.checked);
      this.#markSaved();
    });

    this.resetButton?.addEventListener('click', () => {
      this.settings.reset();
      this.#markSaved('Настройки сброшены');
      this.toast?.show('Настройки сброшены');
    });
  }

  #render() {
    const state = this.settings.snapshot();
    const { muted, volume } = state.audio;
    const percent = Math.round(volume * 100);

    if (this.soundInput) {
      this.soundInput.checked = !muted;
    }

    if (this.volumeInput) {
      this.volumeInput.value = String(percent);
      this.volumeInput.disabled = muted;
      this.volumeInput.style.setProperty('--range-progress', `${percent}%`);
    }

    if (this.volumeOutput) {
      this.volumeOutput.textContent = `${percent}%`;
      this.volumeOutput.closest('.range-row')?.classList.toggle('is-disabled', muted);
    }

    if (this.soundHint) {
      if (muted) {
        this.soundHint.textContent =
          'Звук выключен — эффекты и музыка не воспроизводятся.';
      } else if (percent === 0) {
        this.soundHint.textContent = 'Громкость на нуле — звук не слышен.';
      } else {
        this.soundHint.textContent = 'Эффекты и музыка будут слышны в игре.';
      }
    }

    for (const input of this.qualityInputs) {
      input.checked = input.value === state.graphics.quality;
    }

    if (this.qualityHint) {
      this.qualityHint.textContent = QUALITY_HINTS[state.graphics.quality] ?? '';
    }

    if (this.reduceMotionInput) {
      this.reduceMotionInput.checked = state.motion.reduce;
    }

    // Анимации интерфейса и падающий снег отключаются через CSS
    document.documentElement.dataset.reduceMotion = String(state.motion.reduce);
  }

  #markSaved(message = 'Сохранено') {
    if (this.saveState && this.saveState.textContent !== message) {
      this.saveState.textContent = message;
    }
    this.saveStatus?.classList.add('is-saved');

    window.clearTimeout(this.#saveTimer);
    this.#saveTimer = window.setTimeout(() => {
      if (this.saveState) {
        this.saveState.textContent = SAVE_STATUS_DEFAULT;
      }
      this.saveStatus?.classList.remove('is-saved');
    }, 2000);
  }
}
