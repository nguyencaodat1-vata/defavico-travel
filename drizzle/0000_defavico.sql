CREATE TABLE site_content (
  resource TEXT NOT NULL,
  id TEXT NOT NULL,
  slug TEXT NOT NULL,
  published INTEGER NOT NULL DEFAULT 0,
  deleted INTEGER NOT NULL DEFAULT 0,
  data TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  PRIMARY KEY (resource, id)
);
--> statement-breakpoint
CREATE UNIQUE INDEX content_slug ON site_content (resource, slug) WHERE deleted = 0;
--> statement-breakpoint
CREATE TABLE staff (
  id TEXT PRIMARY KEY NOT NULL,
  email TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  role TEXT NOT NULL,
  active INTEGER NOT NULL DEFAULT 1,
  subject TEXT UNIQUE,
  created_at TEXT NOT NULL
);
--> statement-breakpoint
CREATE TABLE inquiries (
  id TEXT PRIMARY KEY NOT NULL,
  reference TEXT UNIQUE NOT NULL,
  request_key TEXT UNIQUE NOT NULL,
  payload_hash TEXT NOT NULL,
  data TEXT NOT NULL,
  status TEXT NOT NULL,
  created_at TEXT NOT NULL
);
--> statement-breakpoint
CREATE INDEX inquiries_created ON inquiries (created_at);
--> statement-breakpoint
CREATE TABLE inquiry_events (
  id TEXT PRIMARY KEY NOT NULL,
  inquiry_id TEXT NOT NULL REFERENCES inquiries(id),
  status TEXT NOT NULL,
  note TEXT NOT NULL,
  author TEXT NOT NULL,
  created_at TEXT NOT NULL
);
--> statement-breakpoint
CREATE INDEX events_inquiry ON inquiry_events (inquiry_id, created_at);
--> statement-breakpoint
CREATE TABLE notification_outbox (
  id TEXT PRIMARY KEY NOT NULL,
  inquiry_id TEXT NOT NULL REFERENCES inquiries(id),
  recipient_kind TEXT NOT NULL,
  state TEXT NOT NULL DEFAULT 'pending',
  payload TEXT,
  attempted_at TEXT,
  accepted_at TEXT,
  provider_id TEXT,
  UNIQUE (inquiry_id, recipient_kind)
);
