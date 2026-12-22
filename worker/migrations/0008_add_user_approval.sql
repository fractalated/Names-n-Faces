-- New accounts must be approved by an admin before they can see any student
-- data (names, grades, photos), decks or OCR. Signing up only proves someone
-- can type an address on the school domain, not that the address is theirs,
-- and students have addresses on that domain too.
--
-- Every account that already exists is approved here, so no current teacher
-- notices anything. Applying this before deploying the new Worker is safe:
-- the old Worker's sign-ups get the default 0 and simply wait for approval
-- once the new Worker is live.
ALTER TABLE users ADD COLUMN is_approved INTEGER NOT NULL DEFAULT 0;
UPDATE users SET is_approved = 1;
