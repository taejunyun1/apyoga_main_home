CREATE TABLE space_rental_guide (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  capacity TEXT NOT NULL DEFAULT '',
  capacity_public INTEGER NOT NULL DEFAULT 1 CHECK (capacity_public IN (0, 1)),
  available_hours TEXT NOT NULL DEFAULT '',
  available_hours_public INTEGER NOT NULL DEFAULT 1 CHECK (available_hours_public IN (0, 1)),
  equipment TEXT NOT NULL DEFAULT '',
  equipment_public INTEGER NOT NULL DEFAULT 1 CHECK (equipment_public IN (0, 1)),
  location_note TEXT NOT NULL DEFAULT '',
  location_note_public INTEGER NOT NULL DEFAULT 1 CHECK (location_note_public IN (0, 1)),
  policy_note TEXT NOT NULL DEFAULT '',
  policy_note_public INTEGER NOT NULL DEFAULT 1 CHECK (policy_note_public IN (0, 1)),
  pricing TEXT NOT NULL DEFAULT '',
  pricing_public INTEGER NOT NULL DEFAULT 0 CHECK (pricing_public IN (0, 1)),
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

INSERT INTO space_rental_guide (id) VALUES (1);
