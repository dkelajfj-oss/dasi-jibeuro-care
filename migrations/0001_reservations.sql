CREATE TABLE managers (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  services TEXT NOT NULL CHECK (json_valid(services)),
  region TEXT NOT NULL,
  hourly INTEGER NOT NULL CHECK (hourly BETWEEN 1000 AND 500000),
  active INTEGER NOT NULL DEFAULT 1 CHECK(active IN (0,1))
);

CREATE TABLE reservations (
  id TEXT PRIMARY KEY,
  owner TEXT NOT NULL,
  request_id TEXT NOT NULL,
  request_hash TEXT NOT NULL,
  kind TEXT NOT NULL CHECK (kind IN ('direct','random')),
  service TEXT NOT NULL CHECK (service IN ('hospital','meal','care30')),
  region TEXT NOT NULL,
  day TEXT NOT NULL,
  slot TEXT NOT NULL CHECK (slot IN ('am','pm')),
  manager TEXT NOT NULL REFERENCES managers(id),
  price INTEGER NOT NULL,
  contact TEXT,
  state TEXT NOT NULL DEFAULT 'pending' CHECK (state IN ('pending','confirmed','completed','cancelled')),
  consent TEXT NOT NULL,
  created INTEGER NOT NULL,
  updated INTEGER NOT NULL,
  expires INTEGER NOT NULL,
  version INTEGER NOT NULL DEFAULT 1,
  UNIQUE(owner,request_id)
);
CREATE UNIQUE INDEX one_booking_per_manager ON reservations(manager,day,slot) WHERE state <> 'cancelled';
CREATE UNIQUE INDEX one_booking_per_guardian ON reservations(owner,day,slot) WHERE state <> 'cancelled';
CREATE INDEX guardian_history ON reservations(owner,created DESC);
CREATE INDEX queue ON reservations(created DESC,id DESC);
CREATE INDEX reservation_ttl ON reservations(expires);

CREATE TABLE admin_sessions (digest TEXT PRIMARY KEY, expires INTEGER NOT NULL);
CREATE INDEX session_ttl ON admin_sessions(expires);
CREATE TABLE limits (bucket TEXT PRIMARY KEY, hits INTEGER NOT NULL, expires INTEGER NOT NULL);
CREATE INDEX limits_ttl ON limits(expires);
