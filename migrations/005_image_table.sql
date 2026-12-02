CREATE TABLE IF NOT EXISTS image (
  id INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  object_key TEXT NOT NULL UNIQUE,
  mime_type TEXT NOT NULL,
  size_bytes INT NOT NULL,
  width INT,
  height INT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE product_variant
  ADD COLUMN image_id INT,
  ADD CONSTRAINT fk_product_variant_image
    FOREIGN KEY (image_id) REFERENCES image(id) ON DELETE SET NULL;

ALTER TABLE usage
  ADD COLUMN image_id INT,
  ADD CONSTRAINT fk_usage_image
    FOREIGN KEY (image_id) REFERENCES image(id) ON DELETE SET NULL;

CREATE INDEX idx_product_variant_image_id ON product_variant(image_id);
CREATE INDEX idx_usage_image_id ON usage(image_id);