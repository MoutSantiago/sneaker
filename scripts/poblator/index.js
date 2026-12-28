const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../.env') });
const { connect, truncateAll, query } = require('./db');
const { downloadPlaceholder, uploadAndSave } = require('./images');
const { COLOR_HEX, randomColor } = require('./colors');

/**
 * Lista de nombres de usos de productos (ej: running, training, basketball).
 * @type {string[]}
 */
const USAGES = [
  'running',
  'training',
  'basketball',
  'skate',
  'casual',
  'hiking',
  'football',
  'lifestyle',
];

/**
 * Lista de marcas de productos.
 * @type {string[]}
 */
const BRANDS = [
  'Nike',
  'Puma',
  'Adidas',
  'Reebok',
  'New Balance',
  'Converse',
  'Vans',
  'Under Armour',
];

/**
 * Lista de categorías de productos.
 * @type {string[]}
 */
const CATEGORIES = ['Running', 'Training', 'Basketball', 'Skate', 'Casual', 'Football'];

/**
 * Lista de etiquetas (tags) de productos.
 * @type {string[]}
 */
const TAGS = [
  'comodidad',
  'amortiguacion',
  'ligero',
  'duradero',
  'transpirable',
  'estiloso',
  'urbana',
  'competicion',
  'entrenamiento',
  'outdoor',
];

/**
 * Lista de materiales de productos.
 * @type {string[]}
 */
const MATERIALS = ['cuero', 'textil', 'sintetico', 'malla', 'goma'];

/**
 * Tipos de producto validos segun el enum product_type.
 * @type {string[]}
 */
const PRODUCT_TYPES = ['SHOE', 'SOCK', 'SHOELACE', 'INSOLE'];

/**
 * Texto descriptivo para la imagen de cada tipo de producto.
 * @type {Record<string, string>}
 */
const IMAGE_TEXT_BY_TYPE = {
  SHOE: 'zapatillas',
  SOCK: 'medias',
  SHOELACE: 'cordones',
  INSOLE: 'suela',
};

/**
 * Modelos de zapatillas.
 * @type {string[]}
 */
const SHOE_MODELS = [
  'Air Max',
  'Blazer',
  'Cortez',
  'Pegasus',
  'Zoom',
  'Superstar',
  'Gazelle',
  'Samba',
  'Classic Leather',
  'Reebok Pump',
  '574',
  '990',
  'Old Skool',
  'Authentic',
  'Era',
  'UA HOVR',
  'Charged',
  'Mercurial',
  'Phantom',
  'Predator',
];

/**
 * Modelos de medias.
 * @type {string[]}
 */
const SOCK_MODELS = [
  'Medias Deportivas',
  'Medias Running',
  'Medias Casual',
  'Medias Tenis',
  'Medias Trekking',
];

/**
 * Modelos de cordones.
 * @type {string[]}
 */
const SHOELACE_MODELS = [
  'Cordones Planos',
  'Cordones Redondos',
  'Cordones Elasticos',
  'Cordones Trenzados',
  'Cordones Reflectantes',
];

/**
 * Modelos de suelas/plantillas.
 * @type {string[]}
 */
const INSOLE_MODELS = [
  'Plantilla Confort',
  'Plantilla Deportiva',
  'Plantilla Gel',
  'Plantilla Ortopedica',
  'Plantilla Running',
];

/**
 * Modelos disponibles por tipo de producto.
 * @type {Record<string, string[]>}
 */
const MODELS_BY_TYPE = {
  SHOE: SHOE_MODELS,
  SOCK: SOCK_MODELS,
  SHOELACE: SHOELACE_MODELS,
  INSOLE: INSOLE_MODELS,
};

/**
 * Objetivo de variantes por tipo de producto. Total: 200 variantes.
 * @type {Record<string, number>}
 */
const VARIANT_TARGETS = {
  SHOE: 140,
  SOCK: 20,
  SHOELACE: 20,
  INSOLE: 20,
};

/**
 * Cantidad de productos a generar por tipo.
 * @type {Record<string, number>}
 */
const PRODUCT_COUNTS_BY_TYPE = {
  SHOE: 35,
  SOCK: 5,
  SHOELACE: 5,
  INSOLE: 5,
};

/**
 * Variantes por producto (4 variantes x producto para alcanzar los objetivos).
 * @type {number}
 */
const VARIANTS_PER_PRODUCT = 4;

/**
 * Definiciones de promociones a generar.
 * @type {Array<{title: string, description: string, discount: number, type: string, target: string}>}
 */
const SALES = [
  {
    title: 'Oferta Running',
    description: 'Descuento en productos para running.',
    discount: 20,
    type: 'USAGE',
    target: 'running',
  },
  {
    title: 'Descuento Nike',
    description: 'Oferta especial en zapatillas Nike.',
    discount: 15,
    type: 'BRAND',
    target: 'Nike',
  },
  {
    title: 'Categoria Basketball',
    description: 'Rebajas en la categoria Basketball.',
    discount: 25,
    type: 'CATEGORY',
    target: 'Basketball',
  },
  {
    title: 'Etiqueta Ligero',
    description: 'Productos con etiqueta ligero en oferta.',
    discount: 10,
    type: 'TAG',
    target: 'ligero',
  },
  {
    title: 'Outlet Training',
    description: 'Descuento en productos de entrenamiento.',
    discount: 30,
    type: 'USAGE',
    target: 'training',
  },
];

/**
 * Columna de sale_rule correspondiente a cada sale_type.
 * @type {Record<string, string>}
 */
const TYPE_COLUMN = {
  USAGE: 'usage_id',
  BRAND: 'brand_id',
  CATEGORY: 'category_id',
  TAG: 'tag_id',
};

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
 * Devuelve un nombre de modelo aleatorio para un tipo de producto dado.
 *
 * @param {string} type - Tipo de producto (SHOE, SOCK, SHOELACE, INSOLE).
 * @returns {string} Nombre de modelo aleatorio.
 */
function randomModelForType(type) {
  const models = MODELS_BY_TYPE[type];
  return models[Math.floor(Math.random() * models.length)];
}

/**
 * Devuelve una talla aleatoria para una variante.
 *
 * @returns {string} Talla con un decimal (ej: '37.5', '42.0').
 */
function randomSize() {
  const whole = 36 + Math.floor(Math.random() * 11);
  const half = Math.random() < 0.4 ? 0.5 : 0;
  return (whole + half).toFixed(1);
}

/**
 * Ejecuta el poblador completo de la base de datos.
 *
 * El flujo es:
 * 1. Inserta usos (usages) con imagen en bucket/usages/
 * 2. Inserta marcas (brands)
 * 3. Inserta categorias (categories)
 * 4. Inserta etiquetas (tags)
 * 5. Inserta productos de los 4 tipos (product)
 * 6. Vincula productos con categorias, tags y usos
 * 7. Inserta 200 variantes (product_variant) con imagen en bucket/products/
 *    - 140 variantes de zapatillas (SHOE)
 *    - 20 variantes de medias (SOCK)
 *    - 20 variantes de cordones (SHOELACE)
 *    - 20 variantes de suelas (INSOLE)
 * 8. Inserta varias promociones (sale) con sus reglas (sale_rule)
 *
 * Todo se ejecuta dentro de una transaccion. Si falla algo, se hace ROLLBACK.
 *
 * @returns {Promise<void>}
 * @throws {Error} Si falla cualquier paso del poblado, se hace ROLLBACK y se sale con codigo 1.
 */
async function main() {
  const client = await connect();
  try {
    await client.query('BEGIN');
    await truncateAll(client);

    // 1. Usages con imagen en bucket/usages/
    const usageIds = [];
    for (const name of USAGES) {
      const { buffer, contentType } = await downloadPlaceholder('CCCCCC', name);
      const imageId = await uploadAndSave(client, buffer, contentType, 'usages');
      const res = await query(
        client,
        `INSERT INTO usage (name, image_id) VALUES ($1, $2) RETURNING id`,
        [name, imageId],
      );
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
      const res = await query(
        client,
        `INSERT INTO category (name, description) VALUES ($1, $2) RETURNING id`,
        [name, `Categoria ${name}`],
      );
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

    // 5. Products de los 4 tipos
    const productIds = [];
    const productsByType = { SHOE: [], SOCK: [], SHOELACE: [], INSOLE: [] };

    for (const type of PRODUCT_TYPES) {
      const count = PRODUCT_COUNTS_BY_TYPE[type];
      for (let i = 0; i < count; i++) {
        const brandId = brandIds[Math.floor(Math.random() * brandIds.length)];
        const price = (40 + Math.random() * 120).toFixed(2);
        const material = MATERIALS[Math.floor(Math.random() * MATERIALS.length)];
        const model = `${randomModelForType(type)} ${i + 1}`;
        const res = await query(
          client,
          `
          INSERT INTO product (model, description, price, type, material, brand_id)
          VALUES ($1, $2, $3, $4, $5, $6) RETURNING id
        `,
          [model, `Descripcion de ${model}`, price, type, material, brandId],
        );
        const productId = res.rows[0].id;
        productIds.push(productId);
        productsByType[type].push(productId);
      }
    }
    console.log(`Productos insertados: ${productIds.length}`);

    // Vincular productos con categorias, tags y usos
    for (const productId of productIds) {
      const catCount = 1 + Math.floor(Math.random() * 2);
      const cats = shuffle([...categoryIds]).slice(0, catCount);
      for (const catId of cats) {
        await query(client, `INSERT INTO has_category (category_id, product_id) VALUES ($1, $2)`, [
          catId,
          productId,
        ]);
      }

      const tagCount = 2 + Math.floor(Math.random() * 3);
      const tags = shuffle([...tagIds]).slice(0, tagCount);
      for (const tagId of tags) {
        await query(client, `INSERT INTO has_tag (tag_id, product_id) VALUES ($1, $2)`, [
          tagId,
          productId,
        ]);
      }

      const useCount = 1 + Math.floor(Math.random() * 2);
      const uses = shuffle([...usageIds]).slice(0, useCount);
      for (const useId of uses) {
        await query(client, `INSERT INTO product_use (usage_id, product_id) VALUES ($1, $2)`, [
          useId,
          productId,
        ]);
      }
    }

    // 6. Variants (200): distribucion por tipo de producto
    let totalVariants = 0;
    for (const type of PRODUCT_TYPES) {
      const target = VARIANT_TARGETS[type];
      const typeProductIds = productsByType[type];
      const variantsPerProduct = VARIANTS_PER_PRODUCT;
      let typeVariants = 0;

      for (let i = 0; i < typeProductIds.length && typeVariants < target; i++) {
        const productId = typeProductIds[i];
        for (let j = 0; j < variantsPerProduct && typeVariants < target; j++) {
          const size = randomSize();
          const color = randomColor();
          const stock = Math.floor(Math.random() * 101);
          const priority = Math.floor(Math.random() * 6);
          const imageText = IMAGE_TEXT_BY_TYPE[type];

          const hex = COLOR_HEX[color];
          const { buffer, contentType } = await downloadPlaceholder(hex, imageText);
          const imageId = await uploadAndSave(client, buffer, contentType, 'products');

          await query(
            client,
            `
            INSERT INTO product_variant (product_id, size, color, stock, priority, image_id)
            VALUES ($1, $2, $3::color_t, $4, $5, $6)
            ON CONFLICT (product_id, size, color) DO NOTHING
          `,
            [productId, size, color, stock, priority, imageId],
          );

          typeVariants++;
          totalVariants++;
        }
      }
    }

    // 7. Promociones (sale) y reglas (sale_rule)
    for (const saleDef of SALES) {
      const startDate = new Date();
      const endDate = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000); // 30 dias despues

      const saleRes = await query(
        client,
        `
        INSERT INTO sale (title, description, discount_percentage, start_date, end_date)
        VALUES ($1, $2, $3, $4, $5) RETURNING id
      `,
        [saleDef.title, saleDef.description, saleDef.discount, startDate, endDate],
      );
      const saleId = saleRes.rows[0].id;

      const column = TYPE_COLUMN[saleDef.type];

      let targetId;
      if (saleDef.type === 'USAGE') {
        const res = await query(client, `SELECT id FROM usage WHERE name = $1`, [saleDef.target]);
        targetId = res.rows[0]?.id;
      } else if (saleDef.type === 'BRAND') {
        const res = await query(client, `SELECT id FROM brand WHERE name = $1`, [saleDef.target]);
        targetId = res.rows[0]?.id;
      } else if (saleDef.type === 'CATEGORY') {
        const res = await query(client, `SELECT id FROM category WHERE name = $1`, [
          saleDef.target,
        ]);
        targetId = res.rows[0]?.id;
      } else if (saleDef.type === 'TAG') {
        const res = await query(client, `SELECT id FROM tag WHERE name = $1`, [saleDef.target]);
        targetId = res.rows[0]?.id;
      }

      if (targetId) {
        await query(
          client,
          `
          INSERT INTO sale_rule (type, sale_id, ${column})
          VALUES ($1, $2, $3)
        `,
          [saleDef.type, saleId, targetId],
        );
      }
    }
    console.log(`Promociones insertadas: ${SALES.length}`);

    await client.query('COMMIT');
    console.log(`----------------------------------------`);
    console.log(`SEEDER COMPLETADO`);
    console.log(`Productos: ${productIds.length}`);
    console.log(`Variantes: ${totalVariants}`);
    console.log(`Usages: ${usageIds.length}`);
    console.log(`Promociones: ${SALES.length}`);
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
