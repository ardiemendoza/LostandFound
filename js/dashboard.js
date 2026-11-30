// ==========================================
// USER DASHBOARD
// Shows the signed-in account's own data:
//   - listings posted, items returned (Supabase)
//   - unread notifications and pending claims (this browser)
// ==========================================
(function () {
  const recentBody = document.getElementById("recentListingsBody");
  if (!recentBody) return;

  function esc(value) {
    return String(value == null ? "" : value).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#039;" }[c];
    });
  }

  function pad(n) {
    return String(n).padStart(2, "0");
  }

  function setText(id, value) {
    const element = document.getElementById(id);
    if (element) element.textContent = value;
  }

  function readClaims() {
    try {
      return JSON.parse(localStorage.getItem("claims")) || [];
    } catch (error) {
      return [];
    }
  }

  function badge(text, cls) {
    return '<span class="status ' + cls + '" style="position: static">' + esc(text) + "</span>";
  }

  async function loadDashboard() {
    const sessionResult = await window.supabaseClient.auth.getSession();
    const user =
      sessionResult.data && sessionResult.data.session
        ? sessionResult.data.session.user
        : null;

    if (!user) return;

    const email = user.email.trim().toLowerCase();

    // NEW NOTIFICATIONS = unread ones on the Alerts page
    const unread = (typeof getNotifications === "function" ? getNotifications() : []).filter(
      function (n) {
        return n.userEmail === email && !n.read;
      }
    ).length;

    setText("statNotifs", pad(unread));

    // LISTINGS
    let listings = [];

    try {
      listings = await ListingsDB.getByOwnerEmail(email);
    } catch (error) {
      console.error("Dashboard listings error:", error);
      recentBody.innerHTML =
        '<tr><td colspan="3" style="text-align:center;padding:20px">Unable to load your listings.</td></tr>';
      return;
    }

    // Pending claims on this user's listings (claims are kept in this browser)
    const myIds = listings.map(function (l) { return l.id; });
    const pendingClaims = readClaims().filter(function (claim) {
      return claim.status === "Pending" && myIds.indexOf(claim.listingId) !== -1;
    });

    setText("statListings", pad(listings.length));
    setText("statClaims", pad(pendingClaims.length));
    setText(
      "statReturned",
      pad(listings.filter(function (l) { return l.status === "Returned"; }).length)
    );

    // RECENT LISTINGS (latest 5)
    if (listings.length === 0) {
      recentBody.innerHTML =
        '<tr><td colspan="3" style="text-align:center;padding:20px">' +
        "You haven't posted any listings yet.</td></tr>";
      return;
    }

    recentBody.innerHTML = listings
      .slice(0, 5)
      .map(function (item) {
        const hasPending = pendingClaims.some(function (c) { return c.listingId === item.id; });
        let status;

        if (item.status === "Returned") {
          status = badge("Returned", "returned");
        } else if (item.status === "Claimed") {
          status = badge("Claimed", "claimed");
        } else if (hasPending) {
          status = badge("Claim pending", "claimed");
        } else if (item.type === "Lost") {
          status = badge("Lost", "lost");
        } else {
          status = badge("Available", "available");
        }

        return (
          "<tr><td>" +
          '<a class="back-link" href="item-details.html?id=' + encodeURIComponent(item.id) + '">' +
          esc(item.name) + "</a></td><td>" + esc(item.campus) + "</td><td>" + status + "</td></tr>"
        );
      })
      .join("");
  }

  loadDashboard();
})();
