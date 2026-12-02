CREATE TABLE IF NOT EXISTS image (
  id INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  object_key TEXT NOT NULL UNIQUE,
  mime_type TEXT NOT NULL,
  size_bytes INT NOT NULL,
  width INT,
  height INT,
);

ALTER TABLE product_variant
  ADD COLUMN image_id INT;

ALTER TABLE product_variant
  ADD CONSTRAINT fk_variant_image
  FOREIGN KEY (image_id) REFERENCES image(id);

ALTER TABLE usage
  ADD COLUMN image_id INT;

ALTER TABLE usage
  ADD CONSTRAINT fk_variant_image
  FOREIGN KEY (image_id) REFERENCES image(id);
