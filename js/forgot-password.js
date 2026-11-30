// ==========================================
// FORGOT PASSWORD (sign-in page)
// Sends a password reset link to the account's email.
// ==========================================
(function () {
  const link = document.getElementById("forgotPasswordLink");
  if (!link) return;

  link.addEventListener("click", function (event) {
    event.preventDefault();
    openForgotPassword();
  });

  function openForgotPassword() {
    if (document.getElementById("forgotModal")) return;

    // Reuse what was already typed in the email box
    const typed = (document.getElementById("loginEmail") || {}).value || "";
    const prefill = typed.includes("@") ? typed.trim() : "";

    const overlay = document.createElement("div");
    overlay.id = "forgotModal";
    overlay.setAttribute("role", "dialog");
    overlay.setAttribute("aria-modal", "true");
    overlay.style.cssText =
      "position:fixed;inset:0;background:rgba(10,20,45,.55);display:flex;" +
      "align-items:center;justify-content:center;z-index:9999;padding:20px";

    overlay.innerHTML =
      '<div style="background:#fff;border-radius:16px;max-width:400px;width:100%;' +
      'padding:28px;box-shadow:0 20px 50px rgba(0,0,0,.25)">' +
      '<h3 style="margin:0 0 6px;color:#10285a">Reset your password</h3>' +
      '<p class="subtitle" style="margin:0 0 18px">Enter the email you registered with. ' +
      "We'll send you a link to set a new password.</p>" +
      '<form id="forgotForm">' +
      '<div class="form-group"><label for="forgotEmail">School email</label>' +
      '<input class="field" id="forgotEmail" type="email" required ' +
      'placeholder="name@batangas-state-u.edu.ph" value="' + prefill.replace(/"/g, "&quot;") + '" /></div>' +
      '<p id="forgotMessage" class="notice" role="status" aria-live="polite" hidden style="margin-top:14px"></p>' +
      '<div style="display:flex;gap:10px;margin-top:18px;flex-wrap:wrap">' +
      '<button class="btn btn-primary" type="submit" id="forgotSend">Send reset link</button>' +
      '<button class="btn btn-outline" type="button" id="forgotClose">Close</button>' +
      "</div></form></div>";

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
    document.getElementById("forgotClose").addEventListener("click", close);
    document.addEventListener("keydown", onKey);
    document.getElementById("forgotEmail").focus();

    document.getElementById("forgotForm").addEventListener("submit", async function (event) {
      event.preventDefault();

      const email = document.getElementById("forgotEmail").value.trim().toLowerCase();
      const message = document.getElementById("forgotMessage");
      const button = document.getElementById("forgotSend");

      message.hidden = false;
      message.style.color = "";
      button.disabled = true;
      button.textContent = "Sending...";

      try {
        // Page the email link will open (must be allowed in Supabase > Authentication > URL Configuration)
        const redirectTo = new URL("reset-password.html", window.location.href).href;

        const { error } = await window.supabaseClient.auth.resetPasswordForEmail(email, {
          redirectTo: redirectTo,
        });

        if (error) throw error;

        message.textContent =
          "If an account exists for that email, a reset link has been sent. " +
          "Check your inbox and spam folder.";
      } catch (error) {
        console.error("Reset password error:", error);
        message.style.color = "#b42318";
        message.textContent = error.message || "Unable to send the reset link. Please try again.";
      } finally {
        button.disabled = false;
        button.textContent = "Send reset link";
      }
    });
  }
})();
