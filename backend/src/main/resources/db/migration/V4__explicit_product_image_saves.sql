CREATE TABLE product_image (
  id UUID PRIMARY KEY,
  product_id UUID NOT NULL REFERENCES product(id),
  role VARCHAR(20) NOT NULL CHECK (role IN ('FRONT', 'PACKAGING', 'EXTRA')),
  content_type VARCHAR(40) NOT NULL CHECK (content_type IN ('image/jpeg', 'image/png', 'image/webp')),
  data BYTEA NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL,
  UNIQUE(product_id, role)
);

CREATE INDEX product_image_product ON product_image(product_id);
