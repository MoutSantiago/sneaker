CREATE OR REPLACE FUNCTION update_cart_total()
RETURNS TRIGGER AS $$
BEGIN
  -- Restar el valor anterior
  IF TG_OP IN ('UPDATE', 'DELETE') THEN
    UPDATE cart
    SET total_price = total_price - (OLD.unit_price * OLD.quantity)
    WHERE id = OLD.cart_id;
  END IF;

  -- Sumar el valor nuevo
  IF TG_OP IN ('INSERT', 'UPDATE') THEN
    UPDATE cart
    SET total_price = total_price + (NEW.unit_price * NEW.quantity)
    WHERE id = NEW.cart_id;
  END IF;

  RETURN NULL;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_cart_item_total
AFTER INSERT OR UPDATE OR DELETE ON cart_item
FOR EACH ROW
EXECUTE FUNCTION update_cart_total();

-- Recalcular los carritos que ya existen
UPDATE cart c
SET total_price = COALESCE(
  (SELECT SUM(ci.unit_price * ci.quantity)
   FROM cart_item ci
   WHERE ci.cart_id = c.id),
  0
);