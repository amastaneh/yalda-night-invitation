ALTER TABLE party_daily_fortunes
  DROP CONSTRAINT IF EXISTS party_daily_fortunes_fortune_index_check;
ALTER TABLE party_daily_fortunes
  ADD CONSTRAINT party_daily_fortunes_fortune_index_check CHECK (fortune_index >= 0);
