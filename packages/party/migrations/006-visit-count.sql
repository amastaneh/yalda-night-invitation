ALTER TABLE party_families
  ADD COLUMN IF NOT EXISTS visit_count integer NOT NULL DEFAULT 0 CHECK (visit_count >= 0);
