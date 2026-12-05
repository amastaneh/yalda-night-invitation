ALTER TABLE party_families
  ADD COLUMN IF NOT EXISTS reserved_parking_number integer CHECK (reserved_parking_number > 0);
