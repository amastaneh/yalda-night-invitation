-- Expand first so the new app can write three fields while the old app still runs.
ALTER TABLE party_vehicles DROP CONSTRAINT IF EXISTS party_vehicles_brand_check;
ALTER TABLE party_vehicles ADD CONSTRAINT party_vehicles_brand_check
  CHECK (length(trim(brand)) BETWEEN 1 AND 161);
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.columns
    WHERE table_schema='public' AND table_name='party_vehicles' AND column_name='model') THEN
    ALTER TABLE party_vehicles DROP CONSTRAINT IF EXISTS party_vehicles_model_check;
    ALTER TABLE party_vehicles ALTER COLUMN model SET DEFAULT '';
  END IF;
END $$;
