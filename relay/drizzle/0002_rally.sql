CREATE TABLE IF NOT EXISTS rally_rooms (
 code TEXT PRIMARY KEY, rev INTEGER NOT NULL, data TEXT NOT NULL, updated INTEGER NOT NULL
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS rally_expiry ON rally_rooms(updated);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS rally_awards (
 pid TEXT NOT NULL, run TEXT NOT NULL, points INTEGER NOT NULL,
 PRIMARY KEY(pid,run)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS rally_items (
 pid TEXT NOT NULL, item TEXT NOT NULL, cost INTEGER NOT NULL,
 PRIMARY KEY(pid,item)
);
