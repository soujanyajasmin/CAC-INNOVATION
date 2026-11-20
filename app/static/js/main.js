// CTRL ALT CRAC INNOVATIONS (CAC INNOVATION) - Main UI Logic

document.addEventListener("DOMContentLoaded", () => {
  // Toast notifications
  window.showToast = (message, type = "success") => {
    const toast = document.createElement("div");
    toast.className = `cac-toast toast-${type}`;
    toast.textContent = message;
    toast.style.cssText = `
      position: fixed;
      top: 20px;
      right: 20px;
      background: ${type === "success" ? "#10b981" : "#ef4444"};
      color: #ffffff;
      padding: 0.75rem 1.25rem;
      border-radius: 8px;
      font-size: 0.88rem;
      font-weight: 600;
      z-index: 10000;
      box-shadow: 0 4px 20px rgba(0, 0, 0, 0.5);
      animation: fadeIn 0.3s ease;
    `;
    document.body.appendChild(toast);
    setTimeout(() => {
      toast.remove();
    }, 4000);
  };

  // Dark / Light Theme Toggle
  const themeButtons = document.querySelectorAll("#themeToggleBtn");
  const applyTheme = (theme) => {
    const isLight = theme === "light";
    document.body.classList.toggle("light-mode", isLight);
    themeButtons.forEach((btn) => {
      btn.textContent = isLight ? "🌙 Dark" : "☀️ Light";
    });
  };

  const savedTheme = localStorage.getItem("cac_theme") || "dark";
  applyTheme(savedTheme);

  themeButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      const nextTheme = document.body.classList.contains("light-mode") ? "dark" : "light";
      localStorage.setItem("cac_theme", nextTheme);
      applyTheme(nextTheme);
    });
  });

  // Hamburger Mobile/Tablet Menu Toggle
  const navToggle = document.getElementById("navToggle");
  const navLinks = document.getElementById("navLinks");

  if (navToggle && navLinks) {
    const closeMenu = () => {
      navLinks.classList.remove("active");
      navToggle.classList.remove("active");
      navToggle.setAttribute("aria-expanded", "false");
    };

    navToggle.addEventListener("click", () => {
      const isOpen = navLinks.classList.toggle("active");
      navToggle.classList.toggle("active", isOpen);
      navToggle.setAttribute("aria-expanded", String(isOpen));
    });

    // Close menu when clicking any nav link or non-theme action inside navLinks
    navLinks.querySelectorAll("a, button:not(#themeToggleBtn)").forEach((item) => {
      item.addEventListener("click", closeMenu);
    });
  }

  // Lead Enquiry Submission Form Handler
  const enquiryForm = document.getElementById("cac-enquiry-form");
  if (enquiryForm) {
    enquiryForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      const submitBtn = enquiryForm.querySelector("button[type='submit']");
      const originalText = submitBtn ? submitBtn.textContent : "Submit";

      if (submitBtn) {
        submitBtn.textContent = "Analyzing Brief with AI...";
        submitBtn.disabled = true;
      }

      const formData = new FormData(enquiryForm);
      const payload = {
        name: formData.get("name"),
        email: formData.get("email"),
        company: formData.get("company") || null,
        industry: formData.get("industry") || null,
        service_interest: formData.get("service_interest") || null,
        budget: formData.get("budget") || null,
        timeline: formData.get("timeline") || null,
        message: formData.get("message")
      };

      try {
        const res = await fetch("/api/v1/enquiries/public", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload)
        });

        if (res.ok) {
          const data = await res.json();
          window.showToast(
            `Inquiry received! Lead qualification score: ${data.lead_score}/100. Our AI architecture team will contact you shortly.`,
            "success"
          );
          enquiryForm.reset();
        } else {
          window.showToast("Failed to submit inquiry. Please check fields.", "error");
        }
      } catch (err) {
        window.showToast("Network error submitting enquiry.", "error");
      } finally {
        if (submitBtn) {
          submitBtn.textContent = originalText;
          submitBtn.disabled = false;
        }
      }
    });
  }

  // CEO Login Form Handler (Executive Gateway Authorization)
  const ceoLoginForm = document.getElementById("cac-ceo-login-form");
  if (ceoLoginForm) {
    ceoLoginForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      const btn = document.getElementById("ceoSubmitBtn");
      const originalBtnText = btn ? btn.textContent : "Authorize Executive Session →";

      if (btn) {
        btn.disabled = true;
        btn.textContent = "Authorizing Executive Session...";
      }

      const emailInput = document.getElementById("ceoEmail");
      const passwordInput = document.getElementById("ceoPassword");
      const email = emailInput ? emailInput.value.trim() : "";
      const password = passwordInput ? passwordInput.value : "";

      try {
        const res = await fetch("/api/v1/auth/login", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            email,
            password,
            is_ceo_portal: true
          })
        });

        const data = await res.json();

        if (res.ok) {
          window.showToast("Executive session authorized! Loading Executive Command Center...", "success");
          setTimeout(() => {
            window.location.reload();
          }, 600);
        } else {
          window.showToast(data.detail || "Executive authorization failed", "error");
          if (btn) {
            btn.disabled = false;
            btn.textContent = originalBtnText;
          }
        }
      } catch (err) {
        window.showToast("Network error during authorization", "error");
        if (btn) {
          btn.disabled = false;
          btn.textContent = originalBtnText;
        }
      }
    });
  }

  // Admin Portal: Toggle skills container when creating a developer/employee account
  const systemRoleSelect = document.getElementById("systemRole") || document.getElementById("roleName");
  const skillsContainer = document.getElementById("skillsContainer");
  if (systemRoleSelect && skillsContainer) {
    const toggleSkills = (value) => {
      skillsContainer.style.display =
        value === "employee" || value === "developer" ? "block" : "none";
    };

    toggleSkills(systemRoleSelect.value);
    systemRoleSelect.addEventListener("change", (e) => {
      toggleSkills(e.target.value);
    });
  }

  // CEO Project Finalization Handler (Reads data-id attribute from button element)
  window.finalizeProject = async (buttonEl) => {
    const projectId = buttonEl?.getAttribute("data-id");
    if (!projectId) return;

    const originalText = buttonEl.textContent;
    buttonEl.disabled = true;
    buttonEl.textContent = "Finalizing...";

    try {
      const res = await fetch(`/api/v1/projects/${projectId}/finalize`, {
        method: "POST",
        headers: { "Content-Type": "application/json" }
      });
      const data = await res.json();

      if (res.ok) {
        window.showToast(data.message || "Project finalized successfully!", "success");
        setTimeout(() => window.location.reload(), 1000);
      } else {
        window.showToast(data.detail || "Failed to finalize project", "error");
        buttonEl.disabled = false;
        buttonEl.textContent = originalText;
      }
    } catch (err) {
      window.showToast("Network error while finalizing project", "error");
      buttonEl.disabled = false;
      buttonEl.textContent = originalText;
    }
  };

  // Admin Project Manager Assignment Handler (Enforces CEO Finalization Check)
  window.assignProjectToManager = async (clientId, managerId) => {
    try {
      const res = await fetch(
        `/api/v1/projects/assign-manager?client_id=${encodeURIComponent(clientId)}&manager_id=${encodeURIComponent(managerId)}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" }
        }
      );
      const data = await res.json();

      if (res.ok) {
        window.showToast("Manager assigned successfully!", "success");
        setTimeout(() => window.location.reload(), 1000);
      } else {
        window.showToast(
          data.detail || "Assignment blocked: Project requires CEO finalization.",
          "error"
        );
      }
    } catch (err) {
      window.showToast("Network error during assignment", "error");
    }
  };

  // Logout handler
  window.handleLogout = async () => {
    try {
      await fetch("/api/v1/auth/logout", { method: "POST" });
    } finally {
      window.location.href = "/login";
    }
  };
});