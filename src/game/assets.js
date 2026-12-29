/**
 * Манифест ресурсов для AssetLoader.
 *
 * Ключ используется в коде (assets.getImage('player'), audio.play('click')),
 * значение — путь к файлу относительно index.html.
 * Пример:
 *   images: { player: 'assets/images/player.png' },
 *   audio:  { click: 'assets/audio/click.mp3' },
 *   json:   { levels: 'assets/data/levels.json' },
 */
export const ASSETS = {
  images: {},
  audio: {},
  json: {},
};
