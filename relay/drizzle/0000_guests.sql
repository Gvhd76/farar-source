CREATE TABLE IF NOT EXISTS guests (
 room TEXT NOT NULL, token TEXT NOT NULL, pid TEXT NOT NULL, pose TEXT NOT NULL,
 x REAL NOT NULL, z REAL NOT NULL, seen INTEGER NOT NULL, stage INTEGER NOT NULL DEFAULT 0,
 PRIMARY KEY(room,token)
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS guests_seen ON guests(seen);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS events (
 seq INTEGER PRIMARY KEY AUTOINCREMENT, room TEXT NOT NULL, pid TEXT NOT NULL,
 who INTEGER NOT NULL, msg TEXT NOT NULL, uid TEXT NOT NULL, stamp INTEGER NOT NULL,
 UNIQUE(room,pid,uid)
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS feed ON events(room,seq);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS expiry ON events(stamp);
