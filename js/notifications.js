// ==========================================
// NOTIFICATIONS
// Stored in localStorage and addressed to a user's email.
//   1. Your listing is now visible on the feed
//   2. Someone filed a claim request on your item
//   3. You approved / rejected someone's claim request
// ==========================================

function getNotifications() {
  try {
    return JSON.parse(localStorage.getItem("notifications")) || [];
  } catch (error) {
    return [];
  }
}

function saveNotifications(notifications) {
  localStorage.setItem("notifications", JSON.stringify(notifications));
}

// category: "listing" | "claim"
function addNotification(userEmail, category, title, message) {
  if (!userEmail) return;

  const notifications = getNotifications();

  notifications.unshift({
    id: "notif-" + Date.now() + "-" + Math.floor(Math.random() * 10000),
    userEmail: String(userEmail).trim().toLowerCase(),
    category: category,
    title: title,
    message: message,
    read: false,
    createdAt: new Date().toISOString(),
  });

  saveNotifications(notifications);
}

// ==========================================
// NOTIFICATIONS PAGE
// ==========================================

const notificationList = document.getElementById("notificationList");

if (notificationList) {
  const markAllButton = document.getElementById("markAllRead");

  function currentEmail() {
    try {
      const user = JSON.parse(localStorage.getItem("currentUser"));
      return user && user.email ? user.email.trim().toLowerCase() : "";
    } catch (error) {
      return "";
    }
  }

  function escapeText(value) {
    const div = document.createElement("div");
    div.textContent = value == null ? "" : String(value);
    return div.innerHTML;
  }

  function formatNotificationTime(isoString) {
    const date = new Date(isoString);
    if (isNaN(date.getTime())) return "";

    const time = date.toLocaleTimeString("en-US", {
      hour: "numeric",
      minute: "2-digit",
    });

    const today = new Date();
    const yesterday = new Date();
    yesterday.setDate(today.getDate() - 1);

    if (date.toDateString() === today.toDateString()) return "Today · " + time;
    if (date.toDateString() === yesterday.toDateString()) return "Yesterday · " + time;

    return (
      date.toLocaleDateString("en-US", {
        month: "long",
        day: "numeric",
        year: "numeric",
      }) +
      " · " +
      time
    );
  }

  function renderNotifications() {
    const email = currentEmail();

    const mine = getNotifications().filter(function (n) {
      return n.userEmail === email;
    });

    if (markAllButton) {
      markAllButton.disabled = !mine.some(function (n) {
        return !n.read;
      });
    }

    if (mine.length === 0) {
      notificationList.innerHTML =
        '<div style="text-align:center;padding:40px 20px">' +
        '<div style="font-size:40px;margin-bottom:12px">♧</div>' +
        "<h3>No notifications yet</h3>" +
        '<p class="subtitle">Updates about your listings and claim requests will appear here.</p>' +
        "</div>";
      return;
    }

    notificationList.innerHTML = mine
      .map(function (n, index) {
        const isClaim = n.category === "claim";
        const badgeClass = isClaim ? "claimed" : "available";
        const badgeText = isClaim ? "Claim update" : "Listing published";
        const border = index === mine.length - 1 ? "" : "border-bottom:1px solid var(--line);";
        const unreadMark = n.read
          ? ""
          : ' <strong style="color:var(--blue,#2563eb);font-size:12px">● New</strong>';

        return (
          '<div style="padding:15px 0;' + border + '">' +
          '<span class="status ' + badgeClass + '" style="position:static">' +
          badgeText + "</span>" + unreadMark +
          '<h3 style="margin-top:12px">' + escapeText(n.title) + "</h3>" +
          '<p class="subtitle">' + escapeText(n.message) + "</p>" +
          '<small class="helper">' + escapeText(formatNotificationTime(n.createdAt)) + "</small>" +
          "</div>"
        );
      })
      .join("");
  }

  if (markAllButton) {
    markAllButton.addEventListener("click", function () {
      const email = currentEmail();
      const all = getNotifications();

      all.forEach(function (n) {
        if (n.userEmail === email) n.read = true;
      });

      saveNotifications(all);
      renderNotifications();
    });
  }

  renderNotifications();
}
