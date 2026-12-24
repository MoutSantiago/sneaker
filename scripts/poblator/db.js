const { Client } = require('pg');

/**
 * Crea y conecta un cliente de PostgreSQL usando la variable de entorno DATABASE_URL.
 *
 * @returns {Promise<import('pg').Client>} Cliente de PostgreSQL conectado.
 * @throws {Error} Si no se puede conectar a la base de datos.
 */
async function connect() {
  const client = new Client({ connectionString: process.env.DATABASE_URL });
  await client.connect();
  return client;
}

/**
 * Trunca todas las tablas relacionadas con el poblador y reinicia los identity columns.
 * Se utiliza al inicio del seeder para dejar la base de datos limpia.
 *
 * @param {import('pg').Client} client - Cliente de PostgreSQL conectado.
 * @returns {Promise<void>}
 * @throws {Error} Si falla el TRUNCATE.
 */
async function truncateAll(client) {
  await client.query(`
    TRUNCATE TABLE
      sale_rule,
      sale,
      product_variant,
      product_use,
      has_category,
      has_tag,
      product,
      usage,
      brand,
      category,
      tag,
      image
    RESTART IDENTITY CASCADE;
  `);
}

/**
 * Ejecuta una consulta SQL parametrizada en el cliente de PostgreSQL.
 *
 * @param {import('pg').Client} client - Cliente de PostgreSQL conectado.
 * @param {string} text - Consulta SQL con placeholders ($1, $2, ...).
 * @param {any[]} [params=[]] - Valores para los placeholders de la consulta.
 * @returns {Promise<import('pg').QueryResult>} Resultado de la consulta.
 * @throws {Error} Si falla la consulta.
 */
async function query(client, text, params = []) {
  return client.query(text, params);
}

module.exports = { connect, truncateAll, query };
