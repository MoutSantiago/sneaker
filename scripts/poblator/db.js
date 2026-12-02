const { Client } = require('pg');

async function connect() {
  const client = new Client({ connectionString: process.env.DATABASE_URL });
  await client.connect();
  return client;
}

async function truncateAll(client) {
  await client.query(`
    TRUNCATE TABLE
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

async function query(client, text, params = []) {
  return client.query(text, params);
}

module.exports = { connect, truncateAll, query };
