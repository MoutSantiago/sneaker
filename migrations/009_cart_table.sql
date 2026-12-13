CREATE TABLE IF NOT EXISTS cart (
  id INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  user_id INT NOT NULL,
  total_price NUMERIC(10, 2) NOT NULL DEFAULT 0 CHECK (total_price >= 0),

  CONSTRAINT fk_cart_user
    FOREIGN KEY (user_id)
    REFERENCES users(id)
    ON DELETE CASCADE,

  CONSTRAINT uq_cart_user
    UNIQUE (user_id)
);

CREATE TABLE IF NOT EXISTS cart_item (
  cart_id INT NOT NULL,
  product_variant_id INT NOT NULL,
  quantity INT NOT NULL CHECK (quantity > 0),
  unit_price NUMERIC(10, 2) NOT NULL CHECK (unit_price >= 0),
  reserve_date TIMESTAMPTZ,
  reserve_expiration_date TIMESTAMPTZ,

  CONSTRAINT pk_cart_item
    PRIMARY KEY (cart_id, product_variant_id),

  CONSTRAINT fk_cart_item_cart
    FOREIGN KEY (cart_id)
    REFERENCES cart(id)
    ON DELETE CASCADE,

  CONSTRAINT fk_cart_item_product_variant
    FOREIGN KEY (product_variant_id)
    REFERENCES product_variant(id)
    ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_cart_item_product_variant_id
  ON cart_item(product_variant_id);