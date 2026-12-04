import { getFilterLabel } from './catalog-labels';

describe('lib/catalog-labels', () => {
  describe('getFilterLabel', () => {
    it('should translate the colors', () => {
      expect(getFilterLabel('color', 'black')).toBe('Negro');
      expect(getFilterLabel('color', 'light-blue')).toBe('Celeste');
    });

    it('should accept both spellings of grey', () => {
      expect(getFilterLabel('color', 'grey')).toBe('Gris');
      expect(getFilterLabel('color', 'gray')).toBe('Gris');
    });

    it('should ignore case, spaces and underscores in colors', () => {
      expect(getFilterLabel('color', 'Navy Blue')).toBe('Azul marino');
      expect(getFilterLabel('color', 'olive_green')).toBe('Verde oliva');
    });

    it('should translate the usages', () => {
      expect(getFilterLabel('usage', 'basketball')).toBe('Básquet');
      expect(getFilterLabel('usage', 'training')).toBe('Entrenamiento');
    });

    it('should translate the product types', () => {
      expect(getFilterLabel('type', 'SHOE')).toBe('Zapatillas');
      expect(getFilterLabel('type', 'SHOELACE')).toBe('Cordones');
      expect(getFilterLabel('type', 'INSOLE')).toBe('Plantillas');
      expect(getFilterLabel('type', 'SOCK')).toBe('Medias');
    });

    it('should show the brands and categories as they come', () => {
      expect(getFilterLabel('brand', 'New Balance')).toBe('New Balance');
      expect(getFilterLabel('category', 'Running')).toBe('Running');
    });

    it('should show an unknown value as it comes', () => {
      expect(getFilterLabel('color', 'fucsia')).toBe('fucsia');
      expect(getFilterLabel('usage', 'constructor')).toBe('constructor');
    });
  });
});
