ALTER TABLE product
  ADD COLUMN manufacturer_address VARCHAR(500) NOT NULL DEFAULT '',
  ADD COLUMN country_of_origin VARCHAR(100) NOT NULL DEFAULT '';
