CREATE TYPE color_t AS ENUM (
  'black', 'white', 'gray', 'beige', 'tan', 'brown', 'navy blue', 'red', 'burgundy', 'green', 'olive green', 'blue', 'light blue', 'pink', 'purple', 'yellow', 'orange', 'cream', 'off-white', 'gold', 'silver'
);

UPDATE product_variant
SET color = LOWER(color)
WHERE color IS NOT NULL;

UPDATE product_variant
SET color = 'black'
WHERE color NOT IN (
  'black', 'white', 'gray', 'beige', 'tan', 'brown', 'navy blue', 'red', 'burgundy', 'green',
  'olive green', 'blue', 'light blue', 'pink', 'purple', 'yellow', 'orange', 'cream', 'off-white', 'gold', 'silver'
);

ALTER TABLE product_variant
  ALTER COLUMN color TYPE color_t USING color::color_t;
