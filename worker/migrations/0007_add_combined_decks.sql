-- Combined decks ("All Of My Students"): a deck that draws its students live
-- from other decks the same user owns, instead of holding its own entries.
-- A combined deck is an ordinary `decks` row with is_combined = 1 and no
-- deck_entries; deck_sources lists which of the user's decks it includes.
ALTER TABLE decks ADD COLUMN is_combined INTEGER NOT NULL DEFAULT 0;

CREATE TABLE deck_sources (
  deck_id        TEXT NOT NULL,
  source_deck_id TEXT NOT NULL,
  PRIMARY KEY (deck_id, source_deck_id)
);
CREATE INDEX idx_deck_sources_source ON deck_sources(source_deck_id);
