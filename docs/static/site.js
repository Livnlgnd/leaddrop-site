(function () {
  "use strict";
  const $ = (sel) => document.querySelector(sel);

  function escapeHtml(value) {
    return String(value || "").replace(/[&<>"']/g, (c) => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
    }[c]));
  }

  let toastTimer = null;
  function toast(message) {
    const el = $("#toast");
    if (!el) return;
    el.textContent = message;
    el.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove("show"), 4200);
  }
  window.leadDropToast = toast;

  // Mobile navigation
  const menuBtn = $("#menu-btn");
  const navLinks = $("#nav-links");
  if (menuBtn && navLinks) {
    menuBtn.addEventListener("click", () => {
      const open = navLinks.classList.toggle("open");
      menuBtn.setAttribute("aria-expanded", open ? "true" : "false");
    });
  }

  // Catalog filters
  const fIndustry = $("#f-industry");
  const fState = $("#f-state");
  if (fIndustry && fState) {
    const cards = Array.from(document.querySelectorAll(".pack-card"));
    const apply = () => {
      let shown = 0;
      cards.forEach((card) => {
        const ok = (!fIndustry.value || card.dataset.industry === fIndustry.value)
          && (!fState.value || card.dataset.state === fState.value);
        card.style.display = ok ? "" : "none";
        if (ok) shown += 1;
      });
      const count = $("#f-count");
      if (count) count.textContent = shown + (shown === 1 ? " pack" : " packs");
    };
    fIndustry.addEventListener("change", apply);
    fState.addEventListener("change", apply);
  }

  // Sample page: reload on selector change
  const sIndustry = $("#s-industry");
  const sRegion = $("#s-region");
  if (sIndustry && sRegion) {
    const form = sIndustry.closest("form");
    const go = () => { if (form) form.submit(); };
    sIndustry.addEventListener("change", go);
    sRegion.addEventListener("change", go);
  }

  // Static export: dropdowns that navigate directly
  document.querySelectorAll("[data-nav]").forEach((select) => {
    select.addEventListener("change", () => {
      if (select.value) window.location.href = select.value;
    });
  });

  // Support form
  const supportForm = $("#support-form");
  if (supportForm) {
    supportForm.addEventListener("submit", async (event) => {
      event.preventDefault();
      const status = $("#support-status");
      const button = $("#sp-submit");
      const name = ($("#sp-name") || {}).value || "";
      const email = ($("#sp-email") || {}).value || "";
      const subject = ($("#sp-subject") || {}).value || "";
      const message = ($("#sp-message") || {}).value || "";
      const endpoint = supportForm.dataset.endpoint || "";
      const supportEmail = supportForm.dataset.email || "support@example.com";

      if (!email || !email.includes("@") || message.trim().length < 5) {
        if (status) status.textContent = "Add a valid email and a short message.";
        return;
      }
      if (!endpoint) {
        const mailSubject = encodeURIComponent(subject || "Support request");
        const mailBody = encodeURIComponent(
          message + "\n\n— " + (name || email) + "\n" + email);
        window.location.href = "mailto:" + supportEmail + "?subject="
          + mailSubject + "&body=" + mailBody;
        return;
      }
      button.disabled = true;
      button.textContent = "Sending…";
      try {
        const res = await fetch(endpoint, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ name, email, subject, message, company: "" }),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(data.error || "Could not send the message.");
        supportForm.reset();
        if (status) {
          status.innerHTML = "Thanks — your ticket is <strong>"
            + escapeHtml(data.ticket) + "</strong>. A confirmation is on the way to "
            + escapeHtml(email) + ".";
        }
      } catch (err) {
        if (status) status.textContent = err.message;
      } finally {
        button.disabled = false;
        button.textContent = "Send message";
      }
    });
  }

  // Checkout modal
  const modal = $("#checkout-modal");
  let pending = null;

  function closeModal() {
    if (modal) modal.classList.remove("show");
  }

  document.addEventListener("click", (event) => {
    const buy = event.target.closest("[data-buy]");
    if (buy) {
      event.preventDefault();
      pending = {
        pack: buy.dataset.pack,
        tier: buy.dataset.tier,
        name: buy.dataset.name,
        price: buy.dataset.price,
      };
      const summary = $("#co-summary");
      if (summary) {
        summary.innerHTML = "<strong>" + escapeHtml(pending.name) + "</strong><br>"
          + (pending.tier === "subscription" ? "Weekly subscription" : "One-time pack")
          + " &middot; " + escapeHtml(pending.price);
      }
      modal.classList.add("show");
      const email = $("#co-email");
      if (email) email.focus();
      return;
    }
    if (event.target.closest("[data-close]") || event.target === modal) closeModal();
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") closeModal();
  });

  const submit = $("#co-submit");
  if (submit) {
    submit.addEventListener("click", async () => {
      if (!pending) return;
      const email = ($("#co-email") || {}).value || "";
      submit.disabled = true;
      submit.textContent = "Starting checkout…";
      try {
        const res = await fetch("/api/checkout", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ pack_id: pending.pack, tier: pending.tier, email }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Checkout is unavailable right now.");
        if (data.demo) {
          const demo = await fetch("/api/demo-checkout/" + pending.pack, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ email: email || "demo@example.com" }),
          });
          const result = await demo.json();
          if (!demo.ok) throw new Error(result.error || "Demo fulfillment failed.");
          window.location.href = result.download_url;
          return;
        }
        if (data.checkout_url) {
          window.location.href = data.checkout_url;
          return;
        }
        throw new Error("Checkout is not configured yet.");
      } catch (err) {
        toast(err.message);
      } finally {
        submit.disabled = false;
        submit.textContent = "Continue to checkout";
      }
    });
  }
})();
