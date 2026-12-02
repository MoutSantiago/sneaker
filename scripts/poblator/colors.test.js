const { COLOR_HEX, COLOR_NAMES, randomColor } = require('./colors');

describe('COLOR_HEX', () => {
  test('debe contener colores válidos en formato hexadecimal sin #', () => {
    for (const [name, hex] of Object.entries(COLOR_HEX)) {
      expect(hex).toMatch(/^[0-9A-Fa-f]{6}$/);
      expect(name).toBeTruthy();
    }
  });

  test('debe incluir al menos negro y blanco', () => {
    expect(COLOR_HEX.black).toBe('000000');
    expect(COLOR_HEX.white).toBe('FFFFFF');
  });

  test('debe tener al menos 10 colores definidos', () => {
    expect(Object.keys(COLOR_HEX).length).toBeGreaterThanOrEqual(10);
  });
});

describe('COLOR_NAMES', () => {
  test('debe ser un array de strings no vacíos', () => {
    expect(Array.isArray(COLOR_NAMES)).toBe(true);
    for (const name of COLOR_NAMES) {
      expect(typeof name).toBe('string');
      expect(name.length).toBeGreaterThan(0);
    }
  });

  test('debe coincidir con las claves de COLOR_HEX', () => {
    expect(COLOR_NAMES.sort()).toEqual(Object.keys(COLOR_HEX).sort());
  });
});

describe('randomColor', () => {
  test('debe devolver un nombre de color existente en COLOR_HEX', () => {
    for (let i = 0; i < 100; i++) {
      const color = randomColor();
      expect(COLOR_HEX).toHaveProperty(color);
    }
  });

  test('no debe devolver undefined ni cadena vacía', () => {
    for (let i = 0; i < 50; i++) {
      const color = randomColor();
      expect(color).toBeDefined();
      expect(color).not.toBe('');
    }
  });
});
