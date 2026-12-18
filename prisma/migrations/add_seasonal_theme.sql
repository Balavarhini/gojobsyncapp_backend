CREATE TABLE IF NOT EXISTS "seasonal_theme" (
  "id" TEXT PRIMARY KEY,
  "name" TEXT NOT NULL UNIQUE,
  "startDate" TEXT NOT NULL,
  "endDate" TEXT NOT NULL,
  "active" BOOLEAN NOT NULL DEFAULT false,
  "bannerText" TEXT NOT NULL,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);

ALTER TABLE "seasonal_theme" ENABLE ROW LEVEL SECURITY;

INSERT INTO "seasonal_theme" ("id", "name", "startDate", "endDate", "active", "bannerText")
VALUES
  ('season_christmas', 'christmas', '12-15', '12-31', true, 'Merry Christmas from GoJobSync – new jobs this week'),
  ('season_newyear', 'newyear', '12-31', '01-07', true, 'Happy New Year from GoJobSync – start your next chapter'),
  ('season_diwali', 'diwali', '2026-11-08', '2026-11-12', false, 'Happy Diwali from GoJobSync – bright opportunities await'),
  ('season_pongal', 'pongal', '2027-01-14', '2027-01-17', false, 'Happy Pongal from GoJobSync – fresh roles this season')
ON CONFLICT ("name") DO NOTHING;

