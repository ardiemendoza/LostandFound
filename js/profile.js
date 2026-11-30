// ==========================================
// PROFILE PAGE (read-only)
// Profile details can only be changed by an administrator.
// ==========================================
const supabaseClient = window.supabaseClient;

const ADMIN_CONTACT_EMAIL = "ardie_mendoza2005@yahoo.com";
const ADMIN_CONTACT_NAME = "Administrator Lost and Found";

function setView(id, value) {
  document.getElementById(id).textContent = value || "Not provided";
}

function fillProfile(user, profile) {
  const meta = user.user_metadata || {};

  const firstName = profile?.first_name || meta.firstName || "";
  const lastName = profile?.last_name || meta.lastName || "";
  const studentNumber = profile?.student_number || meta.studentNumber || "";
  const campus = profile?.campus || meta.campus || "";
  const contactNumber = profile?.contact_number || meta.contactNumber || "";

  setView("viewFirstName", firstName);
  setView("viewLastName", lastName);
  setView("viewEmail", user.email);
  setView("viewStudentNumber", studentNumber);
  setView("viewCampus", campus);
  setView("viewContactNumber", contactNumber);

  const fullName = (firstName + " " + lastName).trim() || "Student User";
  const initial = (firstName || user.email || "S").charAt(0).toUpperCase();

  document.getElementById("profileName").textContent = fullName;
  document.getElementById("profileSummary").textContent =
    user.email + (campus ? " · " + campus : "");
  document.getElementById("profileAvatar").textContent = initial;
  document.getElementById("userAvatar").textContent = initial;
}

async function loadProfile() {
  const { data: sessionData } = await supabaseClient.auth.getSession();
  const user = sessionData?.session?.user;

  if (!user) {
    window.location.href = "index.html";
    return;
  }

  // The administrator cannot use the student profile page
  if ((user.email || "").toLowerCase() === ADMIN_CONTACT_EMAIL) {
    window.location.replace("admin-dashboard.html");
    return;
  }

  const { data: profile, error } = await supabaseClient
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .maybeSingle();

  if (error) {
    console.error("Profile load error:", error);
  }

  fillProfile(user, profile);
}


// ------------------------------------------
// Administrator contact popup
// ------------------------------------------
function showAdminContact() {
  if (document.getElementById("adminContactModal")) return;

  const overlay = document.createElement("div");
  overlay.id = "adminContactModal";
  overlay.setAttribute("role", "dialog");
  overlay.setAttribute("aria-modal", "true");
  overlay.style.cssText =
    "position:fixed;inset:0;background:rgba(10,20,45,.55);display:flex;" +
    "align-items:center;justify-content:center;z-index:9999;padding:20px";

  overlay.innerHTML =
    '<div style="background:#fff;border-radius:16px;max-width:400px;width:100%;' +
    'padding:28px;text-align:center;box-shadow:0 20px 50px rgba(0,0,0,.25)">' +
    '<div style="font-size:38px;margin-bottom:8px">✉</div>' +
    '<h3 style="margin:0 0 8px;color:#10285a">Contact the administrator</h3>' +
    '<p class="subtitle" style="margin:0 0 18px">To change your profile details, ' +
    "send the administrator a message with the change you need.</p>" +
    '<div style="background:#f3f6fc;border-radius:12px;padding:14px;margin-bottom:18px;text-align:left">' +
    '<div class="helper">Name</div>' +
    '<div style="font-weight:700;margin-bottom:10px">' + ADMIN_CONTACT_NAME + "</div>" +
    '<div class="helper">Email</div>' +
    '<div style="font-weight:700;overflow-wrap:anywhere" id="adminContactEmail">' +
    ADMIN_CONTACT_EMAIL + "</div></div>" +
    '<div style="display:flex;gap:10px;justify-content:center;flex-wrap:wrap">' +
    '<button class="btn btn-outline" type="button" id="adminContactCopy">Copy email</button>' +
    '<button class="btn btn-primary" type="button" id="adminContactClose">Close</button>' +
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
  document.getElementById("adminContactClose").addEventListener("click", close);
  document.addEventListener("keydown", onKey);

  document.getElementById("adminContactCopy").addEventListener("click", async function () {
    const button = this;
    try {
      await navigator.clipboard.writeText(ADMIN_CONTACT_EMAIL);
      button.textContent = "Copied!";
    } catch (error) {
      // Clipboard may be blocked: select the text so it can be copied by hand
      const range = document.createRange();
      range.selectNodeContents(document.getElementById("adminContactEmail"));
      const selection = window.getSelection();
      selection.removeAllRanges();
      selection.addRange(range);
      button.textContent = "Press Ctrl+C";
    }
  });
}

document.getElementById("contactAdminBtn").addEventListener("click", showAdminContact);

// Sign out
const logoutBtn = document.getElementById("logoutBtn");
if (logoutBtn) {
  logoutBtn.addEventListener("click", async function (event) {
    event.preventDefault();
    await supabaseClient.auth.signOut();
    localStorage.removeItem("currentUser");
    window.location.href = "index.html";
  });
}

loadProfile();
