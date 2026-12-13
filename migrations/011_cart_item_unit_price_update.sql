CREATE OR REPLACE FUNCTION sync_cart_item_price()
RETURNS TRIGGER AS $$
BEGIN
  UPDATE cart_item ci
  SET unit_price = NEW.price
  FROM product_variant pv
  WHERE ci.product_variant_id = pv.id
    AND pv.product_id = NEW.id;

  RETURN NULL;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_product_price_sync
AFTER UPDATE OF price ON product
FOR EACH ROW
WHEN (OLD.price IS DISTINCT FROM NEW.price)
EXECUTE FUNCTION sync_cart_item_price();