CREATE TYPE sale_type AS ENUM (
  'CATEGORY',
  'BRAND',
  'TAG',
  'USAGE'
);

CREATE TABLE IF NOT EXISTS sale (
  id INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  discount_percentage INT NOT NULL CHECK (discount_percentage BETWEEN 0 AND 100),
  start_date TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  end_date TIMESTAMPTZ NOT NULL,
  CONSTRAINT sale_dates_check CHECK (end_date >= start_date)
);

CREATE TABLE IF NOT EXISTS sale_rule (
  id INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  type sale_type NOT NULL,
  sale_id INT NOT NULL REFERENCES sale(id) ON DELETE CASCADE,
  brand_id INT REFERENCES brand(id),
  usage_id INT REFERENCES usage(id),
  category_id INT REFERENCES category(id),
  tag_id INT REFERENCES tag(id),
  CONSTRAINT sale_rule_target_check CHECK (
    num_nonnulls(brand_id, usage_id, category_id, tag_id) = 1
    AND CASE type
          WHEN 'BRAND' THEN brand_id IS NOT NULL
          WHEN 'USAGE' THEN usage_id IS NOT NULL
          WHEN 'CATEGORY' THEN category_id IS NOT NULL
          WHEN 'TAG' THEN tag_id IS NOT NULL
        END
  )
);
