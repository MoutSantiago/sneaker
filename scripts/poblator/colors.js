/**
 * Mapa de nombres de color a sus valores hexadecimales sin '#'.
 * Utilizado por el poblador para generar placeholders de colores.
 *
 * @type {Record<string, string>}
 */
const COLOR_HEX = {
  black: '000000',
  white: 'FFFFFF',
  gray: '808080',
  beige: 'F5F5DC',
  tan: 'D2B48C',
  brown: '8B4513',
  'navy blue': '000080',
  red: 'FF0000',
  burgundy: '800020',
  green: '008000',
  'olive green': '808000',
  blue: '0000FF',
  'light blue': 'ADD8E6',
  pink: 'FFC0CB',
  purple: '800080',
  yellow: 'FFFF00',
  orange: 'FFA500',
  cream: 'FFFDD0',
  'off-white': 'F5F5F5',
  gold: 'FFD700',
  silver: 'C0C0C0',
};

/**
 * Lista de nombres de colores disponibles.
 * Se obtiene de las claves de COLOR_HEX.
 *
 * @type {string[]}
 */
const COLOR_NAMES = Object.keys(COLOR_HEX);

/**
 * Devuelve un color aleatorio de la lista de colores disponibles.
 *
 * @returns {string} Nombre de un color aleatorio (ej: 'red', 'blue', 'navy blue').
 */
function randomColor() {
  return COLOR_NAMES[Math.floor(Math.random() * COLOR_NAMES.length)];
}

module.exports = { COLOR_HEX, COLOR_NAMES, randomColor };
