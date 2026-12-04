requireLogin();

// Create (no ?d=) or edit (?d=<combined deck id>) a combined deck — one
// that draws its students live from other decks the user owns (see the
// worker's combinedDeckCards). Only the user's own ordinary decks are
// offered: the built-in All Students / grade decks include students the
// teacher doesn't have in class, which is the whole reason this exists, and
// combined decks can't include other combined decks.
const params = new URLSearchParams(location.search);
const deckId = params.get("d");
const DEFAULT_COMBINED_LABEL = "All Of My Students";

const labelInput = document.getElementById("combine-label");
const listEl = document.getElementById("source-list");
const totalEl = document.getElementById("combine-total");
const errorEl = document.getElementById("combine-error");
const submitBtn = document.getElementById("combine-submit");

function checkboxes() {
  return [...listEl.querySelectorAll("input[type=checkbox]")];
}

function updateTotal() {
  const n = checkboxes().filter((c) => c.checked).length;
  totalEl.textContent = `${n} deck${n === 1 ? "" : "s"} selected`;
}

async function init() {
  const decks = await loadDecks(true);
  const sources = decks.filter((d) => !d.isCombined);
  let current = null;
  if (deckId) {
    current = decks.find((d) => d.id === deckId && d.isCombined);
    if (!current) {
      document.getElementById("title").textContent = "Deck not found";
      document.getElementById("combine-form").classList.add("hidden");
      return;
    }
    document.getElementById("title").textContent = `Edit "${current.label}"`;
    labelInput.value = current.label;
    submitBtn.textContent = "Save Changes";
    document.getElementById("danger-zone").classList.remove("hidden");
  } else {
    labelInput.value = DEFAULT_COMBINED_LABEL;
  }

  if (sources.length === 0) {
    listEl.innerHTML = `<p>You don't have any decks to combine yet. <a href="deck-builder.html">Create a deck</a> for each of your classes first.</p>`;
    submitBtn.disabled = true;
    return;
  }

  // New: every deck starts checked (the usual case is "all my classes"),
  // so the teacher just unticks any that aren't a class. Editing: what the
  // deck includes now.
  const included = new Set(current ? current.sourceDeckIds : sources.map((d) => d.id));
  listEl.innerHTML = sources.map((d) => `
    <label class="source-deck-option">
      <input type="checkbox" value="${escapeHtml(d.id)}" ${included.has(d.id) ? "checked" : ""}>
      <span>${escapeHtml(d.label)}<small>${d.entryCount} student${d.entryCount === 1 ? "" : "s"}</small></span>
    </label>
  `).join("");
  checkboxes().forEach((c) => c.addEventListener("change", updateTotal));
  updateTotal();
}

function setAll(checked) {
  checkboxes().forEach((c) => { c.checked = checked; });
  updateTotal();
}
document.getElementById("select-all").addEventListener("click", () => setAll(true));
document.getElementById("select-none").addEventListener("click", () => setAll(false));

document.getElementById("combine-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  errorEl.textContent = "";
  const label = labelInput.value.trim();
  const sourceDeckIds = checkboxes().filter((c) => c.checked).map((c) => c.value);
  if (!label) {
    errorEl.textContent = "Give the deck a name.";
    return;
  }
  if (sourceDeckIds.length === 0) {
    errorEl.textContent = "Pick at least one deck to include.";
    return;
  }
  submitBtn.disabled = true;
  const res = await apiFetch(deckId ? `/api/decks/${encodeURIComponent(deckId)}` : "/api/decks", {
    method: deckId ? "PATCH" : "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ label, sourceDeckIds }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    errorEl.textContent = data.error || "Could not save the deck.";
    submitBtn.disabled = false;
    return;
  }
  await loadDecks(true);
  location.href = "index.html";
});

document.getElementById("delete-deck-btn").addEventListener("click", async () => {
  if (!confirm(`Delete the deck "${labelInput.value.trim()}"? The decks it draws from are kept.`)) return;
  await apiFetch(`/api/decks/${encodeURIComponent(deckId)}`, { method: "DELETE" });
  await loadDecks(true);
  location.href = "index.html";
});

init();
