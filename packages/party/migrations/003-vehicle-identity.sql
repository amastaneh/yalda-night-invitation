-- Apply after deploying the three-field application. Preserve existing model data.
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.columns
    WHERE table_schema='public' AND table_name='party_vehicles' AND column_name='model') THEN
    UPDATE party_vehicles SET brand = CASE
      WHEN trim(model) <> '' AND lower(right(trim(brand),length(trim(model)))) <> lower(trim(model))
      THEN trim(brand) || ' ' || trim(model)
      ELSE trim(brand) END;
    UPDATE party_families SET revision=revision+1,updated_at=now()
      WHERE id IN (SELECT family_id FROM party_vehicles);
    ALTER TABLE party_vehicles DROP COLUMN model;
  END IF;
END $$;
