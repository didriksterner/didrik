-- Existing projects are credited to the profile's artist name.
UPDATE "projects"
SET "artist" = COALESCE((SELECT "name" FROM "profile" WHERE "id" = 1), '')
WHERE "artist" = '';
