requireLogin();

async function init() {
  const me = await loadMe();
  if (!me.isAdmin) {
    location.href = "index.html";
    return;
  }

  const listEl = document.getElementById("users-list");
  listEl.innerHTML = "<p>Loading…</p>";

  const res = await apiFetch("/api/admin/users");
  if (!res.ok) {
    listEl.innerHTML = `<p class="error-msg">Could not load users.</p>`;
    return;
  }
  const data = await res.json();

  listEl.innerHTML = "";
  // Accounts waiting for approval come first, so they're easy to spot.
  data.users.sort((a, b) => (isWaiting(a) ? 0 : 1) - (isWaiting(b) ? 0 : 1));
  for (const user of data.users) {
    const row = document.createElement("div");
    row.className = "card user-row";
    const created = new Date(user.created_at).toLocaleDateString();
    const isSelf = user.email === me.email;
    const waiting = isWaiting(user);
    row.innerHTML = `
      <div class="user-row-info">
        <div class="user-row-email">${escapeHtml(user.email)}${user.is_admin ? ' <span class="admin-badge">Admin</span>' : ""}${waiting ? ' <span class="admin-badge pending-badge">Waiting for approval</span>' : ""}</div>
        <div class="user-row-meta">${user.decks_count} deck${user.decks_count === 1 ? "" : "s"} &middot; joined ${created}</div>
      </div>
      <div class="user-row-actions">
        ${isSelf || user.is_admin ? "" : `<button class="approve-btn${waiting ? "" : " secondary"}">${waiting ? "Approve" : "Remove Access"}</button>`}
        ${isSelf ? "" : '<button class="danger delete-btn">Delete Account</button>'}
      </div>
    `;
    const approveBtn = row.querySelector(".approve-btn");
    if (approveBtn) {
      approveBtn.addEventListener("click", async () => {
        const approve = isWaiting(user);
        if (approve && !confirm(`Approve ${user.email}? They'll be able to see every student's name, grade and photo. Only approve staff you recognize.`)) return;
        if (!approve && !confirm(`Remove ${user.email}'s access? They'll stay signed up but see nothing until approved again.`)) return;
        const res = await apiFetch(`/api/admin/users/${user.id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ isApproved: approve }),
        });
        const body = await res.json();
        if (!res.ok) {
          alert(body.error || "Could not change approval");
          return;
        }
        init();
      });
    }
    if (!isSelf) {
      row.querySelector(".delete-btn").addEventListener("click", async () => {
        if (!confirm(`Permanently delete ${user.email}'s account? This deletes all of their decks and cannot be undone. Their students in the shared master database are unaffected.`)) return;
        const delRes = await apiFetch(`/api/admin/users/${user.id}`, { method: "DELETE" });
        const delData = await delRes.json();
        if (!delRes.ok) {
          alert(delData.error || "Could not delete account");
          return;
        }
        row.remove();
      });
    }
    listEl.appendChild(row);
  }

  if (data.users.length === 0) {
    listEl.innerHTML = "<p>No accounts yet.</p>";
  }
}

function isWaiting(user) {
  return !user.is_admin && !user.is_approved;
}

init();
