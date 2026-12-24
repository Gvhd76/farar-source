CREATE TABLE IF NOT EXISTS roof (
 room TEXT PRIMARY KEY, rev INTEGER NOT NULL, stamp INTEGER NOT NULL, state TEXT NOT NULL
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS roof_age ON roof(stamp);
