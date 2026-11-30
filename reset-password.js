// ==========================================
// RESET PASSWORD PAGE
// Opened from the link in the reset email.
// ==========================================
(function () {
  const client = window.supabaseClient;

  const status = document.getElementById("resetStatus");
  const form = document.getElementById("resetForm");
  const message = document.getElementById("resetMessage");
  const button = document.getElementById("resetBtn");

  let formShown = false;

  function showForm() {
    if (formShown) return;
    formShown = true;
    status.hidden = true;
    form.hidden = false;
  }

  function showInvalid() {
    if (formShown) return;
    status.innerHTML =
      "This reset link is invalid or has expired. " +
      '<a class="back-link" href="index.html">Go back</a> and use "Forgot password?" to get a new one.';
  }

  // Supabase signs the person in with a temporary session when the link is opened
  client.auth.onAuthStateChange(function (event) {
    if (event === "PASSWORD_RECOVERY") {
      showForm();
    }
  });

  // Fallback in case the event fired before this script was listening
  setTimeout(async function () {
    if (formShown) return;

    const fromEmailLink =
      window.location.hash.includes("type=recovery") ||
      window.location.search.includes("code=");

    const { data } = await client.auth.getSession();

    if (data && data.session && fromEmailLink) {
      showForm();
    } else {
      showInvalid();
    }
  }, 1500);

  form.addEventListener("submit", async function (event) {
    event.preventDefault();

    const password = document.getElementById("newPassword").value;
    const confirm = document.getElementById("confirmNewPassword").value;

    message.hidden = false;
    message.style.color = "#b42318";

    if (password.length < 8) {
      message.textContent = "Password must be at least 8 characters.";
      return;
    }

    if (password !== confirm) {
      message.textContent = "Passwords do not match.";
      return;
    }

    button.disabled = true;
    button.textContent = "Updating...";

    try {
      const { error } = await client.auth.updateUser({ password: password });
      if (error) throw error;

      await client.auth.signOut();
      localStorage.removeItem("currentUser");

      form.reset();
      message.style.color = "";
      message.textContent = "Password updated! Redirecting to sign in...";

      setTimeout(function () {
        window.location.href = "index.html";
      }, 1800);
    } catch (error) {
      console.error("Reset password error:", error);
      message.textContent = error.message || "Unable to update your password.";
      button.disabled = false;
      button.textContent = "Update password";
    }
  });
})();
