// ==========================================
// ADMIN DASHBOARD
// Only the administrator account can use this page.
// The database enforces this too (see supabase-admin-setup.sql).
// ==========================================
const ADMIN_EMAIL = "ardie_mendoza2005@yahoo.com";
const supabaseClient = window.supabaseClient;

const CAMPUSES = [
  "ARASOF Nasugbu Campus",
  "Lemery Campus",
  "Alangilan Campus",
  "Pablo Borbon Campus",
  "JPLPC Malvar Campus",
  "Balayan Campus",
  "San Juan Campus",
  "Mabini Campus",
  "Lobo Campus",
  "Rosario Campus",
  "Lipa Campus",
];

let allListings = [];
let allUsers = [];

function esc(value) {
  return String(value == null ? "" : value).replace(/[&<>"']/g, function (c) {
    return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#039;" }[c];
  });
}

// Full technical details of a Supabase error (message, code, details, hint)
function describeError(error) {
  if (!error) return "Unknown error";
  const parts = [error.message || String(error)];
  if (error.code) parts.push("code: " + error.code);
  if (error.details) parts.push("details: " + error.details);
  if (error.hint) parts.push("hint: " + error.hint);
  return parts.join(" · ");
}

function showMessage(text, isError) {
  const box = document.getElementById("adminMessage");
  box.hidden = false;
  box.textContent = text;
  box.style.color = isError ? "#b42318" : "";
}

function formatDate(iso) {
  const date = new Date(iso);
  if (isNaN(date.getTime())) return "";
  return date.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

function fullName(user) {
  return ((user.first_name || "") + " " + (user.last_name || "")).trim() || "(no name)";
}

// Opens the listing in read-only mode
function viewLink(l) {
  return (
    '<a class="back-link" href="item-details.html?id=' + encodeURIComponent(l.id) + '">' +
    esc(l.name) + "</a>"
  );
}

function typeBadge(type) {
  const cls = type === "Lost" ? "lost" : "available";
  return '<span class="status ' + cls + '" style="position:static">' + esc(type) + "</span>";
}

// A listing counts as "open" until it is claimed or returned
function isOpen(listing) {
  return listing.status !== "Claimed" && listing.status !== "Returned";
}

// ------------------------------------------
// Data
// ------------------------------------------
async function loadListings() {
  const { data, error } = await supabaseClient
    .from("listings")
    .select("id,type,name,campus,posted_by,status,date,created_at")
    .order("created_at", { ascending: false });

  if (error) throw error;
  allListings = data || [];
}

async function loadUsers() {
  const { data, error } = await supabaseClient.rpc("admin_list_users");
  if (error) throw error;
  allUsers = data || [];
}

// ------------------------------------------
// Rendering
// ------------------------------------------
function renderStats() {
  const pad = function (n) {
    return String(n).padStart(2, "0");
  };

  document.getElementById("statUsers").textContent = pad(allUsers.length);
  document.getElementById("statListings").textContent = pad(allListings.length);
  document.getElementById("statLost").textContent = pad(
    allListings.filter(function (l) { return l.type === "Lost" && isOpen(l); }).length
  );
  document.getElementById("statFound").textContent = pad(
    allListings.filter(function (l) { return l.type === "Found" && isOpen(l); }).length
  );
}

function renderRecent() {
  const body = document.getElementById("recentBody");
  const recent = allListings.slice(0, 8);

  if (recent.length === 0) {
    body.innerHTML = '<tr><td colspan="4" style="text-align:center;padding:20px">No listings yet.</td></tr>';
    return;
  }

  body.innerHTML = recent
    .map(function (l) {
      return (
        "<tr><td>" + viewLink(l) + "</td><td>" + esc(l.campus) + "</td><td>" +
        esc(l.posted_by) + "</td><td>" + typeBadge(l.type) + "</td></tr>"
      );
    })
    .join("");
}

function renderListingsTable() {
  const body = document.getElementById("listingsBody");
  const q = document.getElementById("listingSearch").value.trim().toLowerCase();

  const rows = allListings.filter(function (l) {
    return (
      !q ||
      (l.name || "").toLowerCase().includes(q) ||
      (l.campus || "").toLowerCase().includes(q) ||
      (l.posted_by || "").toLowerCase().includes(q)
    );
  });

  if (rows.length === 0) {
    body.innerHTML = '<tr><td colspan="6" style="text-align:center;padding:20px">No listings found.</td></tr>';
    return;
  }

  body.innerHTML = rows
    .map(function (l) {
      return (
        "<tr><td>" + viewLink(l) + "</td><td>" + typeBadge(l.type) + "</td><td>" +
        esc(l.campus) + "</td><td>" + esc(l.posted_by) + "</td><td>" +
        esc(formatDate(l.created_at)) + "</td><td>" +
        '<a class="btn btn-light" href="item-details.html?id=' + encodeURIComponent(l.id) +
        '" style="padding:6px 14px;margin-right:6px">View</a>' +
        '<button class="btn btn-outline" type="button" data-delete-listing="' + esc(l.id) +
        '" style="padding:6px 14px">Delete</button></td></tr>'
      );
    })
    .join("");
}

function renderUsersTable() {
  const body = document.getElementById("usersBody");
  const q = document.getElementById("userSearch").value.trim().toLowerCase();

  const rows = allUsers.filter(function (u) {
    return (
      !q ||
      fullName(u).toLowerCase().includes(q) ||
      (u.email || "").toLowerCase().includes(q) ||
      (u.campus || "").toLowerCase().includes(q)
    );
  });

  if (rows.length === 0) {
    body.innerHTML = '<tr><td colspan="4" style="text-align:center;padding:20px">No students found.</td></tr>';
    return;
  }

  body.innerHTML = rows
    .map(function (u) {
      return (
        "<tr><td>" + esc(fullName(u)) + "</td><td>" + esc(u.email) + "</td><td>" +
        esc(u.campus) + "</td><td>" +
        '<button class="btn btn-primary" type="button" data-manage-user="' + esc(u.id) +
        '" style="padding:6px 14px">Manage</button></td></tr>'
      );
    })
    .join("");
}

function renderAll() {
  renderStats();
  renderRecent();
  renderListingsTable();
  renderUsersTable();
}

// ------------------------------------------
// Panels
// ------------------------------------------
function openPanel(id) {
  document.getElementById("listingsPanel").style.display = id === "listingsPanel" ? "block" : "none";
  document.getElementById("usersPanel").style.display = id === "usersPanel" ? "block" : "none";
  document.getElementById(id).scrollIntoView({ behavior: "smooth", block: "start" });
}

function closePanels() {
  document.getElementById("listingsPanel").style.display = "none";
  document.getElementById("usersPanel").style.display = "none";
}

// ------------------------------------------
// Delete a listing
// ------------------------------------------
async function deleteListing(id) {
  const listing = allListings.find(function (l) { return l.id === id; });
  if (!listing) return;

  if (!confirm('Delete the listing "' + listing.name + '"? This cannot be undone.')) return;

  const { data, error } = await supabaseClient.from("listings").delete().eq("id", id).select();

  if (error || !data || data.length === 0) {
    console.error("Delete listing error:", error);
    showMessage("Unable to delete the listing. Check that the admin SQL setup was run.", true);
    return;
  }

  allListings = allListings.filter(function (l) { return l.id !== id; });
  renderAll();
  showMessage('Listing "' + listing.name + '" was deleted.', false);
}

// ------------------------------------------
// Manage a user (modal)
// ------------------------------------------
function openUserModal(userId) {
  const user = allUsers.find(function (u) { return u.id === userId; });
  if (!user) return;

  const campusOptions = CAMPUSES.map(function (c) {
    return "<option" + (c === user.campus ? " selected" : "") + ">" + esc(c) + "</option>";
  }).join("");

  const overlay = document.createElement("div");
  overlay.style.cssText =
    "position:fixed;inset:0;background:rgba(10,20,45,.55);display:flex;" +
    "align-items:center;justify-content:center;z-index:9999;padding:20px";

  overlay.innerHTML =
    '<div style="background:#fff;border-radius:16px;max-width:440px;width:100%;padding:28px;' +
    'box-shadow:0 20px 50px rgba(0,0,0,.25);max-height:90vh;overflow:auto">' +
    '<h3 style="margin:0 0 4px;color:#10285a">Manage student</h3>' +
    '<p class="subtitle" style="margin:0 0 18px">' + esc(user.email) + "</p>" +
    '<div class="form-group"><label for="mFirst">First name</label>' +
    '<input class="field" id="mFirst" value="' + esc(user.first_name) + '" /></div>' +
    '<div class="form-group" style="margin-top:12px"><label for="mLast">Last name</label>' +
    '<input class="field" id="mLast" value="' + esc(user.last_name) + '" /></div>' +
    '<div class="form-group" style="margin-top:12px"><label for="mCampus">Campus</label>' +
    '<select class="select" id="mCampus">' + campusOptions + "</select></div>" +
    '<div class="form-group" style="margin-top:12px"><label for="mContact">Contact number</label>' +
    '<input class="field" id="mContact" type="tel" placeholder="09XX XXX XXXX" value="' +
    esc(user.contact_number) + '" /></div>' +
    '<p id="mMessage" class="notice" hidden style="margin-top:14px"></p>' +
    '<div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:20px">' +
    '<button class="btn btn-primary" type="button" id="mSave">Save changes</button>' +
    '<button class="btn btn-outline" type="button" id="mCancel">Cancel</button>' +
    '<button class="btn btn-outline" type="button" id="mDelete" style="margin-left:auto;color:#b42318">Delete user</button>' +
    "</div></div>";

  document.body.appendChild(overlay);

  const close = function () { overlay.remove(); };
  const modalMessage = function (text) {
    const box = document.getElementById("mMessage");
    box.hidden = false;
    box.textContent = text;
  };

  overlay.addEventListener("click", function (e) { if (e.target === overlay) close(); });
  document.getElementById("mCancel").addEventListener("click", close);

  document.getElementById("mSave").addEventListener("click", async function () {
    const first = document.getElementById("mFirst").value.trim();
    const last = document.getElementById("mLast").value.trim();
    const campus = document.getElementById("mCampus").value;
    const contact = document.getElementById("mContact").value.trim();

    if (!first || !last) {
      modalMessage("First name and last name are required.");
      return;
    }

    const { error } = await supabaseClient.rpc("admin_update_user", {
      target: user.id,
      p_first: first,
      p_last: last,
      p_campus: campus,
      p_contact: contact,
    });

    if (error) {
      console.error("Update user error:", error);
      modalMessage(error.message || "Unable to update the user.");
      return;
    }

    user.first_name = first;
    user.last_name = last;
    user.campus = campus;
    user.contact_number = contact || null;
    renderUsersTable();
    close();
    showMessage("Updated " + first + " " + last + ".", false);
  });

  document.getElementById("mDelete").addEventListener("click", async function () {
    const ok = confirm(
      "Permanently delete " + fullName(user) + " (" + user.email + ")?\n\n" +
      "Their account and all of their listings will be removed. This cannot be undone."
    );
    if (!ok) return;

    const { error } = await supabaseClient.rpc("admin_delete_user", { target: user.id });

    if (error) {
      console.error("Delete user error:", error);
      modalMessage(error.message || "Unable to delete the user.");
      return;
    }

    allUsers = allUsers.filter(function (u) { return u.id !== user.id; });

    try {
      await loadListings(); // their listings were removed too
    } catch (err) {
      console.error(err);
    }

    renderAll();
    close();
    showMessage("Deleted " + fullName(user) + " and their listings.", false);
  });
}

// ------------------------------------------
// Start
// ------------------------------------------
async function init() {
  const sessionResult = await supabaseClient.auth.getSession();
  const user = sessionResult.data && sessionResult.data.session
    ? sessionResult.data.session.user
    : null;

  if (!user) {
    window.location.replace("index.html");
    return;
  }

  if ((user.email || "").toLowerCase() !== ADMIN_EMAIL) {
    window.location.replace("user-dashboard.html");
    return;
  }

  document.getElementById("adminApp").style.visibility = "visible";

  const problems = [];

  try {
    await loadListings();
  } catch (error) {
    console.error("Listings load error:", error);
    problems.push("Listings: " + describeError(error));
  }

  try {
    await loadUsers();
  } catch (error) {
    console.error("Users load error:", error);
    problems.push("Users: " + describeError(error));
  }

  renderAll();

  if (problems.length > 0) {
    showMessage(
      "Unable to load some dashboard data. " + problems.join(" | ") +
        " (Make sure supabase-admin-setup.sql was run in Supabase.)",
      true
    );
  }
}

document.getElementById("openListings").addEventListener("click", function () { openPanel("listingsPanel"); });
document.getElementById("openUsers").addEventListener("click", function () { openPanel("usersPanel"); });

document.querySelectorAll("[data-close-panel]").forEach(function (button) {
  button.addEventListener("click", closePanels);
});

document.getElementById("listingSearch").addEventListener("input", renderListingsTable);
document.getElementById("userSearch").addEventListener("input", renderUsersTable);

document.getElementById("listingsBody").addEventListener("click", function (event) {
  const button = event.target.closest("[data-delete-listing]");
  if (button) deleteListing(button.dataset.deleteListing);
});

document.getElementById("usersBody").addEventListener("click", function (event) {
  const button = event.target.closest("[data-manage-user]");
  if (button) openUserModal(button.dataset.manageUser);
});

document.getElementById("logoutBtn").addEventListener("click", async function (event) {
  event.preventDefault();
  await supabaseClient.auth.signOut();
  localStorage.removeItem("currentUser");
  window.location.href = "index.html";
});

init();
