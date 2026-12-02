const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../.env') });
const { connect, truncateAll, query } = require('./db');
const { downloadPlaceholder, uploadAndSave } = require('./images');
const { COLOR_HEX, randomColor } = require('./colors');

/**
 * Lista de nombres de usos de productos (ej: running, training, basketball).
 * @type {string[]}
 */
const USAGES = ['running', 'training', 'basketball', 'skate', 'casual', 'hiking', 'football', 'lifestyle'];

/**
 * Lista de marcas de zapatillas.
 * @type {string[]}
 */
const BRANDS = ['Nike', 'Puma', 'Adidas', 'Reebok', 'New Balance', 'Converse', 'Vans', 'Under Armour'];

/**
 * Lista de categorías de productos.
 * @type {string[]}
 */
const CATEGORIES = ['Running', 'Training', 'Basketball', 'Skate', 'Casual', 'Football'];

/**
 * Lista de etiquetas (tags) de productos.
 * @type {string[]}
 */
const TAGS = ['comodidad', 'amortiguacion', 'ligero', 'duradero', 'transpirable', 'estiloso', 'urbana', 'competicion', 'entrenamiento', 'outdoor'];

/**
 * Lista de materiales de productos.
 * @type {string[]}
 */
const MATERIALS = ['cuero', 'textil', 'sintetico', 'malla', 'goma'];

/**
 * Lista de modelos de zapatillas para generar nombres de productos.
 * @type {string[]}
 */
const MODELS = [
  'Air Max', 'Blazer', 'Cortez', 'Pegasus', 'Zoom', 'Superstar', 'Gazelle', 'Samba',
  'Classic Leather', 'Reebok Pump', '574', '990', 'Old Skool', 'Authentic', 'Era',
  'UA HOVR', 'Charged', 'Mercurial', 'Phantom', 'Predator'
];

/**
 * Mezcla los elementos de un array en su lugar (algoritmo Fisher-Yates).
 *
 * @param {any[]} array - Array a mezclar.
 * @returns {any[]} El mismo array con sus elementos reordenados aleatoriamente.
 */
function shuffle(array) {
  for (let i = array.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [array[i], array[j]] = [array[j], array[i]];
  }
  return array;
}

/**
 * Ejecuta el poblador completo de la base de datos.
 *
 * El flujo es:
 * 1. Inserta 8 usos (usages) con imagen en bucket/usages/
 * 2. Inserta 8 marcas (brands)
 * 3. Inserta 6 categorías (categories)
 * 4. Inserta 10 etiquetas (tags)
 * 5. Inserta 40 productos (products)
 * 6. Vincula productos con categorías, tags y usos
 * 7. Inserta 150 variantes (product_variant) con imagen en bucket/products/
 *    - 30 productos con 4 variantes cada uno
 *    - 10 productos con 3 variantes cada uno
 *    - Máximo una variante por producto en la selección ponderada aleatoria
 *
 * Todo se ejecuta dentro de una transacción. Si falla algo, se hace ROLLBACK.
 *
 * @returns {Promise<void>}
 * @throws {Error} Si falla cualquier paso del poblado, se hace ROLLBACK y se sale con código 1.
 */
async function main() {
  const client = await connect();
  try {
    await client.query('BEGIN');
    await truncateAll(client);

    // 1. Usages (8) con imagen en bucket/usages/
    const usageIds = [];
    for (const name of USAGES) {
      const { buffer, contentType } = await downloadPlaceholder('CCCCCC');
      const imageId = await uploadAndSave(client, buffer, contentType, 'usages');
      const res = await query(client, `INSERT INTO usage (name, image_id) VALUES ($1, $2) RETURNING id`, [name, imageId]);
      usageIds.push(res.rows[0].id);
    }
    console.log(`Usages insertados: ${usageIds.length}`);

    // 2. Brands
    const brandIds = [];
    for (const name of BRANDS) {
      const res = await query(client, `INSERT INTO brand (name) VALUES ($1) RETURNING id`, [name]);
      brandIds.push(res.rows[0].id);
    }
    console.log(`Marcas insertadas: ${brandIds.length}`);

    // 3. Categories
    const categoryIds = [];
    for (const name of CATEGORIES) {
      const res = await query(client, `INSERT INTO category (name, description) VALUES ($1, $2) RETURNING id`, [name, `Categoria ${name}`]);
      categoryIds.push(res.rows[0].id);
    }
    console.log(`Categorias insertadas: ${categoryIds.length}`);

    // 4. Tags
    const tagIds = [];
    for (const name of TAGS) {
      const res = await query(client, `INSERT INTO tag (name) VALUES ($1) RETURNING id`, [name]);
      tagIds.push(res.rows[0].id);
    }
    console.log(`Tags insertados: ${tagIds.length}`);

    // 5. Products (40)
    const productIds = [];
    for (let i = 0; i < 40; i++) {
      const brandId = brandIds[Math.floor(Math.random() * brandIds.length)];
      const price = (40 + Math.random() * 120).toFixed(2);
      const material = MATERIALS[Math.floor(Math.random() * MATERIALS.length)];
      const model = `${MODELS[Math.floor(Math.random() * MODELS.length)]} ${i + 1}`;
      const res = await query(client, `
        INSERT INTO product (model, description, price, type, material, brand_id)
        VALUES ($1, $2, $3, 'SHOE', $4, $5) RETURNING id
      `, [model, `Descripcion de ${model}`, price, material, brandId]);
      productIds.push(res.rows[0].id);
    }
    console.log(`Productos insertados: ${productIds.length}`);

    // Vincular productos con categorias, tags y usos
    for (const productId of productIds) {
      const catCount = 1 + Math.floor(Math.random() * 2);
      const cats = shuffle([...categoryIds]).slice(0, catCount);
      for (const catId of cats) {
        await query(client, `INSERT INTO has_category (category_id, product_id) VALUES ($1, $2)`, [catId, productId]);
      }

      const tagCount = 2 + Math.floor(Math.random() * 3);
      const tags = shuffle([...tagIds]).slice(0, tagCount);
      for (const tagId of tags) {
        await query(client, `INSERT INTO has_tag (tag_id, product_id) VALUES ($1, $2)`, [tagId, productId]);
      }

      const useCount = 1 + Math.floor(Math.random() * 2);
      const uses = shuffle([...usageIds]).slice(0, useCount);
      for (const useId of uses) {
        await query(client, `INSERT INTO product_use (usage_id, product_id) VALUES ($1, $2)`, [useId, productId]);
      }
    }

    // 6. Variants (150): 30 productos x 4 variantes + 10 productos x 3 variantes = 150
    const variantCounts = [];
    for (let i = 0; i < 30; i++) variantCounts.push(4);
    for (let i = 0; i < 10; i++) variantCounts.push(3);
    shuffle(variantCounts);

    let totalVariants = 0;
    for (let i = 0; i < productIds.length; i++) {
      const productId = productIds[i];
      const count = variantCounts[i];
      for (let j = 0; j < count; j++) {
        const size = (36 + Math.floor(Math.random() * 10) + (Math.random() < 0.3 ? 0.5 : 0)).toFixed(1);
        const color = randomColor();
        const stock = Math.floor(Math.random() * 101);
        const priority = Math.floor(Math.random() * 6);

        const hex = COLOR_HEX[color];
        const { buffer, contentType } = await downloadPlaceholder(hex);
        const imageId = await uploadAndSave(client, buffer, contentType, 'products');

        await query(client, `
          INSERT INTO product_variant (product_id, size, color, stock, priority, image_id)
          VALUES ($1, $2, $3::color_t, $4, $5, $6)
          ON CONFLICT (product_id, size, color) DO NOTHING
        `, [productId, size, color, stock, priority, imageId]);

        totalVariants++;
      }
    }

    await client.query('COMMIT');
    console.log(`----------------------------------------`);
    console.log(`SEEDER COMPLETADO`);
    console.log(`Productos: ${productIds.length}`);
    console.log(`Variantes: ${totalVariants}`);
    console.log(`Usages: ${usageIds.length}`);
    console.log(`----------------------------------------`);
  } catch (error) {
    await client.query('ROLLBACK').catch(() => {});
    console.error('Error en seeder:', error.message);
    process.exit(1);
  } finally {
    await client.end();
  }
}

main();
