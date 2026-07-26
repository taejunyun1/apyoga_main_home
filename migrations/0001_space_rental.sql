CREATE TABLE space_time_slots (
  id TEXT PRIMARY KEY,
  label TEXT NOT NULL,
  start_time TEXT NOT NULL,
  end_time TEXT NOT NULL,
  is_active INTEGER NOT NULL DEFAULT 1 CHECK (is_active IN (0, 1)),
  display_order INTEGER NOT NULL,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE space_bookings (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  phone TEXT NOT NULL,
  email TEXT NOT NULL,
  booking_date TEXT NOT NULL,
  time_slot_id TEXT NOT NULL REFERENCES space_time_slots(id),
  start_time TEXT NOT NULL,
  end_time TEXT NOT NULL,
  guest_count INTEGER NOT NULL CHECK (guest_count BETWEEN 1 AND 100),
  purpose TEXT NOT NULL,
  request_message TEXT NOT NULL DEFAULT '',
  privacy_consent INTEGER NOT NULL CHECK (privacy_consent IN (0, 1)),
  terms_consent INTEGER NOT NULL CHECK (terms_consent IN (0, 1)),
  status TEXT NOT NULL CHECK (status IN ('pending', 'approved', 'rejected', 'cancelled', 'completed')),
  admin_note TEXT,
  rejection_reason TEXT,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE UNIQUE INDEX idx_space_bookings_active_date_slot
ON space_bookings (booking_date, time_slot_id)
WHERE status IN ('pending', 'approved');

CREATE TABLE space_blocked_slots (
  id TEXT PRIMARY KEY,
  booking_date TEXT NOT NULL,
  time_slot_id TEXT REFERENCES space_time_slots(id),
  reason TEXT,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE admin_sessions (
  id TEXT PRIMARY KEY,
  expires_at TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE email_deliveries (
  id TEXT PRIMARY KEY,
  booking_id TEXT NOT NULL REFERENCES space_bookings(id),
  event_type TEXT NOT NULL,
  recipient TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('pending', 'sent', 'failed')),
  provider_message_id TEXT,
  error_message TEXT,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  sent_at TEXT
);

CREATE TABLE audit_logs (
  id TEXT PRIMARY KEY,
  actor_type TEXT NOT NULL,
  action TEXT NOT NULL,
  entity_type TEXT NOT NULL,
  entity_id TEXT NOT NULL,
  details_json TEXT,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

INSERT INTO space_time_slots (id,label,start_time,end_time,is_active,display_order) VALUES
 ('morning','오전','09:00','12:00',1,1),
 ('afternoon','오후','13:00','16:00',1,2),
 ('evening','저녁','17:00','20:00',1,3);
