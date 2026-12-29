import { EVENTS } from '../core/events.js';

/**
 * Навигация по вкладкам сайта: «Знакомство», «Кодеры», «Игра», «Настройки».
 *
 * Разметка:
 *   [role="tab"][data-tab="name"][aria-controls="panel-id"] — кнопки вкладок;
 *   панели с id из aria-controls (показ/скрытие через hidden);
 *   [data-tab-link="name"] — любой элемент-ссылка на вкладку (кнопка в контенте,
 *   логотип и т. п.).
 *
 * Поддерживает стрелки ←/→, Home/End, хэш в адресе (#game, #settings) и
 * сообщает о переключении событием TAB_CHANGED. Не путать с UIManager:
 * тот управляет игровыми экранами внутри сцены, а этот класс — вкладками сайта.
 */
export class TabNavigation {
  #onKeyDown = (event) => {
    if (event.altKey || event.ctrlKey || event.metaKey) return;

    const tab = event.target.closest?.('[role="tab"][data-tab]');
    if (!tab || !this.tablist.contains(tab)) return;

    const index = this.tabs.indexOf(tab);
    if (index === -1) return;

    let nextIndex = null;
    switch (event.key) {
      case 'ArrowRight':
        nextIndex = (index + 1) % this.tabs.length;
        break;
      case 'ArrowLeft':
        nextIndex = (index - 1 + this.tabs.length) % this.tabs.length;
        break;
      case 'Home':
        nextIndex = 0;
        break;
      case 'End':
        nextIndex = this.tabs.length - 1;
        break;
      default:
        return;
    }

    event.preventDefault();
    this.select(this.tabs[nextIndex].dataset.tab, { focus: true });
  };

  /**
   * @param {object} options
   * @param {HTMLElement} options.tablist контейнер с кнопками вкладок
   * @param {import('../core/EventBus.js').EventBus} [options.bus]
   * @param {string|null} [options.initial] вкладка по умолчанию (если в адресе нет хэша)
   */
  constructor({ tablist, bus = null, initial = null }) {
    this.tablist = tablist;
    this.bus = bus;
    this.initial = initial;
    this.tabs = [...tablist.querySelectorAll('[role="tab"][data-tab]')];
    this.panels = new Map();
    this.current = null;

    for (const tab of this.tabs) {
      const panelId = tab.getAttribute('aria-controls');
      const panel = panelId ? document.getElementById(panelId) : null;
      if (panel) {
        this.panels.set(tab.dataset.tab, panel);
      }
    }

    this.#bind();
  }

  /** Имена вкладок по порядку. */
  get names() {
    return this.tabs.map((tab) => tab.dataset.tab);
  }

  /** Есть ли вкладка с таким именем. */
  has(name) {
    return this.tabs.some((tab) => tab.dataset.tab === name);
  }

  /** Выбрать вкладку по хэшу адреса или вкладку по умолчанию. */
  init() {
    const fromHash = this.#readHash();
    const fallback = this.initial && this.has(this.initial) ? this.initial : null;
    const first = this.tabs[0]?.dataset.tab ?? null;
    const target = fromHash && this.has(fromHash) ? fromHash : fallback ?? first;
    if (target) {
      this.select(target, { updateHash: false, emit: false });
    }
    return this;
  }

  /**
   * Переключить вкладку.
   * @param {string} name
   * @param {object} [options]
   * @param {boolean} [options.focus] перевести фокус на кнопку вкладки
   * @param {boolean} [options.updateHash] записать хэш в адресную строку
   * @param {boolean} [options.emit] отправлять ли событие TAB_CHANGED
   */
  select(name, { focus = false, updateHash = true, emit = true } = {}) {
    const tab = this.#tab(name);
    if (!tab) return false;

    const previous = this.current;

    for (const item of this.tabs) {
      const active = item === tab;
      item.setAttribute('aria-selected', String(active));
      item.tabIndex = active ? 0 : -1;
    }

    for (const [panelName, panel] of this.panels) {
      panel.hidden = panelName !== name;
    }

    this.current = name;

    if (focus) {
      tab.focus();
    }
    if (updateHash) {
      this.#writeHash(name);
    }
    if (emit && name !== previous) {
      // Новая вкладка открывается с начала страницы, а не с места прокрутки старой
      window.scrollTo(0, 0);
      this.bus?.emit(EVENTS.TAB_CHANGED, { tab: name, previous });
    }

    return true;
  }

  #tab(name) {
    return this.tabs.find((tab) => tab.dataset.tab === name) ?? null;
  }

  #bind() {
    this.tablist.addEventListener('click', (event) => {
      const tab = event.target.closest?.('[role="tab"][data-tab]');
      if (!tab || !this.tablist.contains(tab)) return;
      this.select(tab.dataset.tab);
    });

    this.tablist.addEventListener('keydown', this.#onKeyDown);

    // Ссылки на вкладки из любого места страницы
    document.addEventListener('click', (event) => {
      const link = event.target.closest?.('[data-tab-link]');
      if (!link) return;
      const name = link.dataset.tabLink;
      if (!this.has(name)) return;
      event.preventDefault();
      this.select(name);
      // Кнопка-источник может оказаться в скрытой панели — уводим фокус на вкладку
      this.#tab(name)?.focus({ preventScroll: true });
    });

    window.addEventListener('hashchange', () => {
      const name = this.#readHash();
      if (name && this.has(name) && name !== this.current) {
        this.select(name, { updateHash: false });
      }
    });
  }

  #readHash() {
    try {
      return decodeURIComponent(window.location.hash.replace(/^#/, ''));
    } catch {
      return '';
    }
  }

  #writeHash(name) {
    try {
      const { pathname, search, hash } = window.location;
      const next = `${pathname}${search}#${name}`;
      if (`${pathname}${search}${hash}` !== next) {
        window.history.replaceState(null, '', next);
      }
    } catch {
      /* история недоступна (например, file://) — переключаемся без адреса */
    }
  }
}
