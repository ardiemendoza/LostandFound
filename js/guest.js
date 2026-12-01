// ==========================================
// GUEST MODE
// Guests can browse the feed and view item details,
// but cannot post, claim, or open account pages.
// ==========================================
(function () {
  const MESSAGE = "You need an account to interact";

  // Pages that need an account
  const LOCKED_PAGES = /(report-item|profile|my-listings|notifications|user-dashboard)\.html/;
  // Pages a guest should be sent away from if they open them directly
  const REDIRECT_PAGES = ["report-item.html", "my-listings.html", "notifications.html"];

  const currentPage = window.location.pathname.split("/").pop() || "index.html";

  function isLoggedIn() {
    try {
      const user = JSON.parse(localStorage.getItem("currentUser"));
      return !!(user && user.email);
    } catch (error) {
      return false;
    }
  }

  // ------------------------------------------
  // "Browse listings" (guest) -> sign out first
  // ------------------------------------------
  document.addEventListener("click", async function (event) {
    const link = event.target.closest("[data-guest-browse]");
    if (!link) return;

    event.preventDefault();

    try {
      if (window.supabaseClient) {
        // "local" only signs out this browser, not other devices
        await window.supabaseClient.auth.signOut({ scope: "local" });
      }
    } catch (error) {
      console.error("Guest sign-out error:", error);
    }

    localStorage.removeItem("currentUser");
    window.location.href = link.getAttribute("href");
  });

  // ------------------------------------------
  // Logout button (sidebar): really sign out, then go to the sign-in page
  // ------------------------------------------
  document.addEventListener("click", async function (event) {
    const logout = event.target.closest(".logout-btn");
    if (!logout) return;

    event.preventDefault();

    try {
      if (window.supabaseClient) {
        await window.supabaseClient.auth.signOut();
      }
    } catch (error) {
      console.error("Logout error:", error);
    }

    localStorage.removeItem("currentUser");
    window.location.href = "index.html";
  });

  // ------------------------------------------
  // Popup message
  // ------------------------------------------
  function showGuestMessage() {
    if (document.getElementById("guestModal")) return;

    const overlay = document.createElement("div");
    overlay.id = "guestModal";
    overlay.setAttribute("role", "dialog");
    overlay.setAttribute("aria-modal", "true");
    overlay.style.cssText =
      "position:fixed;inset:0;background:rgba(10,20,45,.55);display:flex;" +
      "align-items:center;justify-content:center;z-index:9999;padding:20px";

    overlay.innerHTML =
      '<div style="background:#fff;border-radius:16px;max-width:380px;width:100%;' +
      'padding:28px;text-align:center;box-shadow:0 20px 50px rgba(0,0,0,.25)">' +
      '<div style="font-size:38px;margin-bottom:8px">🔒</div>' +
      '<h3 style="margin:0 0 8px;color:#10285a">' + MESSAGE + "</h3>" +
      '<p style="margin:0 0 20px;color:#5b6b8c;font-size:14px">' +
      "Sign in or create an account to report items, submit claims, and manage your profile.</p>" +
      '<div style="display:flex;gap:10px;justify-content:center;flex-wrap:wrap">' +
      '<a class="btn btn-primary" href="index.html">Sign in</a>' +
      '<button class="btn btn-outline" type="button" id="guestModalClose">Close</button>' +
      "</div></div>";

    document.body.appendChild(overlay);

    function close() {
      overlay.remove();
      document.removeEventListener("keydown", onKey);
    }
    function onKey(event) {
      if (event.key === "Escape") close();
    }

    overlay.addEventListener("click", function (event) {
      if (event.target === overlay) close();
    });
    document.getElementById("guestModalClose").addEventListener("click", close);
    document.addEventListener("keydown", onKey);
  }

  // ------------------------------------------
  // Logged-in users: just double-check the session is still valid
  // ------------------------------------------
  if (isLoggedIn()) {
    // The administrator cannot use the student pages
    try {
      const stored = JSON.parse(localStorage.getItem("currentUser"));
      if (stored.email.trim().toLowerCase() === "ardie_mendoza2005@yahoo.com") {
        // Read-only listing view is allowed for the administrator
        if (currentPage !== "item-details.html") {
          window.location.replace("admin-dashboard.html");
        }
        return;
      }
    } catch (error) {
      // ignore
    }

    if (window.supabaseClient) {
      window.supabaseClient.auth.getSession().then(function (result) {
        if (!result.data.session) {
          localStorage.removeItem("currentUser");
          window.location.reload();
        }
      });
    }
    return;
  }

  // ==========================================
  // Everything below only runs for guests
  // ==========================================

  // Direct visits to account-only pages -> back to the feed with a message
  if (REDIRECT_PAGES.indexOf(currentPage) !== -1) {
    sessionStorage.setItem("guestNotice", "1");
    window.location.replace("feed.html");
    return;
  }

  // Show the message after being redirected
  if (sessionStorage.getItem("guestNotice")) {
    sessionStorage.removeItem("guestNotice");
    showGuestMessage();
  }

  // Look disabled
  const style = document.createElement("style");
  style.textContent = ".guest-locked{opacity:.5;cursor:not-allowed !important}";
  document.head.appendChild(style);

  document.querySelectorAll("a[href]").forEach(function (link) {
    if (LOCKED_PAGES.test(link.getAttribute("href"))) {
      link.classList.add("guest-locked");
    }
  });

  // Guests have nothing to log out of
  document.querySelectorAll(".logout-btn").forEach(function (button) {
    button.title = "Sign in";
    const label = button.querySelector("span");
    if (label) label.textContent = "Sign in";
  });

  document.querySelectorAll(".top-actions .avatar").forEach(function (avatar) {
    avatar.textContent = "G";
    avatar.title = "Guest";
  });

  const claimButton = document.querySelector('#claimForm button[type="submit"]');
  if (claimButton) claimButton.classList.add("guest-locked");

  // Block links to account pages (capture phase runs before other handlers)
  document.addEventListener(
    "click",
    function (event) {
      const link = event.target.closest("a[href]");
      if (!link) return;

      if (LOCKED_PAGES.test(link.getAttribute("href"))) {
        event.preventDefault();
        event.stopImmediatePropagation();
        showGuestMessage();
      }
    },
    true
  );

  // Block claiming and posting
  document.addEventListener(
    "submit",
    function (event) {
      if (event.target.id === "claimForm" || event.target.id === "reportForm") {
        event.preventDefault();
        event.stopImmediatePropagation();
        showGuestMessage();
      }
    },
    true
  );
})();
