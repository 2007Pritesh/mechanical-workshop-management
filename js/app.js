/**
 * ============================================================================
 * app.js - Shared Layout, Authentication Guard, Navigation, Notifications & UI
 * ============================================================================
 */

(function (global) {
  "use strict";

  const ROLE_PERMISSIONS = {
    Administrator: [
      "dashboard",
      "inventory",
      "add-tool",
      "issue",
      "returns",
      "students",
      "damaged",
      "missing",
      "reports",
      "settings"
    ],
    "Workshop Staff": [
      "dashboard",
      "inventory",
      "issue",
      "returns",
      "damaged",
      "missing",
      "reports"
    ],
    Student: ["dashboard", "inventory"]
  };

  const NAV_ITEMS = [
    { key: "dashboard", label: "Dashboard", icon: "bi-speedometer2", href: "dashboard.html", section: "Overview" },
    { key: "inventory", label: "Tool Inventory", icon: "bi-tools", href: "inventory.html", section: "Inventory" },
    { key: "add-tool", label: "Add New Tool", icon: "bi-plus-square", href: "inventory.html?action=add", section: "Inventory" },
    { key: "issue", label: "Issue Tools", icon: "bi-box-arrow-up-right", href: "issue-tools.html", section: "Operations" },
    { key: "returns", label: "Return Tools", icon: "bi-box-arrow-in-down-left", href: "return-tools.html", section: "Operations" },
    { key: "students", label: "Student Management", icon: "bi-people", href: "students.html", section: "Records" },
    { key: "damaged", label: "Damaged Tools", icon: "bi-wrench-adjustable", href: "damaged-tools.html", section: "Records" },
    { key: "missing", label: "Missing Tools", icon: "bi-exclamation-triangle", href: "missing-tools.html", section: "Records" },
    { key: "reports", label: "Reports", icon: "bi-file-earmark-bar-graph", href: "reports.html", section: "Analytics" },
    { key: "settings", label: "Settings", icon: "bi-gear", href: "settings.html", section: "System" }
  ];

  function escapeHtml(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function formatDate(isoDate) {
    if (!isoDate) return "-";
    const parts = String(isoDate).split("-");
    if (parts.length !== 3) return isoDate;
    const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    const mIdx = parseInt(parts[1], 10) - 1;
    return `${parts[2]} ${months[mIdx] || parts[1]} ${parts[0]}`;
  }

  function getTodayISO() {
    return StorageService.getRelativeDateISO(0);
  }

  function isOverdue(expectedReturnDate, remainingQty) {
    if (!expectedReturnDate || Number(remainingQty) <= 0) return false;
    return expectedReturnDate < getTodayISO();
  }

  function daysOverdue(expectedReturnDate) {
    if (!expectedReturnDate) return 0;
    const today = new Date(getTodayISO() + "T00:00:00");
    const due = new Date(expectedReturnDate + "T00:00:00");
    const diff = Math.floor((today - due) / (1000 * 60 * 60 * 24));
    return diff > 0 ? diff : 0;
  }

  function ensureToastContainer() {
    let container = document.getElementById("toastStack");
    if (!container) {
      container = document.createElement("div");
      container.id = "toastStack";
      container.className = "toast-stack";
      document.body.appendChild(container);
    }
    return container;
  }

  function showToast(message, type = "success") {
    const container = ensureToastContainer();
    const bgMap = {
      success: "text-bg-success",
      danger: "text-bg-danger",
      warning: "text-bg-warning",
      info: "text-bg-primary"
    };
    const iconMap = {
      success: "bi-check-circle-fill",
      danger: "bi-x-circle-fill",
      warning: "bi-exclamation-triangle-fill",
      info: "bi-info-circle-fill"
    };

    const toastEl = document.createElement("div");
    toastEl.className = `toast align-items-center ${bgMap[type] || "text-bg-dark"} border-0 show shadow`;
    toastEl.setAttribute("role", "alert");
    toastEl.innerHTML = `
      <div class="d-flex">
        <div class="toast-body d-flex align-items-center gap-2">
          <i class="bi ${iconMap[type] || "bi-info-circle"}"></i>
          <span>${escapeHtml(message)}</span>
        </div>
        <button type="button" class="btn-close btn-close-white me-2 m-auto" aria-label="Close"></button>
      </div>
    `;
    toastEl.querySelector(".btn-close").addEventListener("click", () => toastEl.remove());
    container.appendChild(toastEl);

    setTimeout(() => {
      toastEl.remove();
    }, 4200);
  }

  function getInitials(name) {
    const parts = String(name || "U").trim().split(/\s+/);
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  }

  function logout() {
    StorageService.clearSession();
    window.location.href = "../index.html";
  }

  function canAccess(role, pageKey) {
    const allowed = ROLE_PERMISSIONS[role] || [];
    return allowed.includes(pageKey);
  }

  function getNotifications(session) {
    const issues = StorageService.getIssues();
    const incidents = StorageService.getIncidents();
    const alerts = [];

    if (session.role === "Student") {
      const myOverdue = issues.filter(
        (i) => i.studentId === session.studentId && isOverdue(i.expectedReturnDate, i.remainingQty)
      );
      myOverdue.forEach((i) => {
        alerts.push({
          title: `Overdue: ${i.toolName} (${i.remainingQty} qty)`,
          sub: `Due ${formatDate(i.expectedReturnDate)} (${daysOverdue(i.expectedReturnDate)}d overdue)`,
          href: "dashboard.html",
          tone: "danger"
        });
      });
      return alerts;
    }

    issues
      .filter((i) => isOverdue(i.expectedReturnDate, i.remainingQty))
      .forEach((i) => {
        alerts.push({
          title: `Overdue Return: ${i.toolName}`,
          sub: `${i.studentName} (${i.issueId}) - ${daysOverdue(i.expectedReturnDate)} day(s) late`,
          href: `return-tools.html?issueId=${encodeURIComponent(i.issueId)}`,
          tone: "danger"
        });
      });

    incidents
      .filter((inc) => inc.status === "Reported Missing" || inc.status === "Under Repair")
      .slice(0, 3)
      .forEach((inc) => {
        alerts.push({
          title: `${inc.type === "DAMAGED" ? "Damaged" : "Missing"}: ${inc.toolName} (${inc.quantity})`,
          sub: `${inc.status} • ${formatDate(inc.dateReported)}`,
          href: inc.type === "DAMAGED" ? "damaged-tools.html" : "missing-tools.html",
          tone: inc.type === "DAMAGED" ? "warning" : "danger"
        });
      });

    return alerts;
  }

  function renderSidebar(session, activePageKey) {
    const allowedKeys = ROLE_PERMISSIONS[session.role] || [];
    const visibleItems = NAV_ITEMS.filter((item) => allowedKeys.includes(item.key));

    let currentSection = "";
    const linksHtml = visibleItems
      .map((item) => {
        let sectionHtml = "";
        if (item.section !== currentSection) {
          currentSection = item.section;
          sectionHtml = `<div class="sidebar-section-label">${escapeHtml(currentSection)}</div>`;
        }
        const isActive = item.key === activePageKey ? "active" : "";
        return `
          ${sectionHtml}
          <a href="${item.href}" class="sidebar-link ${isActive}" title="${escapeHtml(item.label)}">
            <i class="bi ${item.icon}"></i>
            <span>${escapeHtml(item.label)}</span>
          </a>
        `;
      })
      .join("");

    return `
      <aside class="sidebar" id="appSidebar" aria-label="Primary Navigation">
        <div class="sidebar-header">
          <img src="../assets/images/logo.svg" alt="Workshop Logo" width="36" height="36" />
          <div class="sidebar-brand-text">
            <strong>MechWork TMS</strong>
            <small>Workshop Inventory</small>
          </div>
        </div>
        <nav class="sidebar-nav">
          ${linksHtml}
          <div class="sidebar-section-label">Account</div>
          <button type="button" class="sidebar-link logout-link" id="sidebarLogoutBtn" title="Logout">
            <i class="bi bi-box-arrow-left"></i>
            <span>Logout</span>
          </button>
        </nav>
        <div class="sidebar-footer">
          Role: <strong class="text-white">${escapeHtml(session.role)}</strong>
        </div>
      </aside>
      <div class="sidebar-backdrop" id="sidebarBackdrop"></div>
    `;
  }

  function renderTopbar(session) {
    const alerts = getNotifications(session);
    const formattedToday = new Date().toLocaleDateString("en-IN", {
      weekday: "short",
      day: "2-digit",
      month: "short",
      year: "numeric"
    });

    const alertItemsHtml =
      alerts.length > 0
        ? alerts
            .map(
              (a) => `
          <a href="${a.href}" class="dropdown-item py-2 border-bottom text-wrap">
            <div class="fw-semibold small text-${a.tone === "danger" ? "danger" : "warning"}">${escapeHtml(a.title)}</div>
            <div class="text-muted" style="font-size: 0.75rem;">${escapeHtml(a.sub)}</div>
          </a>`
            )
            .join("")
        : `<div class="p-3 text-center text-muted small">All caught up! No urgent alerts.</div>`;

    return `
      <header class="topbar no-print">
        <div class="topbar-left">
          <button type="button" class="sidebar-toggle-btn" id="sidebarToggleBtn" aria-label="Toggle Sidebar" title="Collapse/Expand Sidebar">
            <i class="bi bi-list fs-5"></i>
          </button>
          <div class="d-flex align-items-center gap-2 d-lg-none">
            <img src="../assets/images/logo.svg" alt="Logo" width="28" height="28" />
            <span class="fw-bold text-navy small">MechWork TMS</span>
          </div>
          <div class="topbar-search d-none d-md-block">
            <i class="bi bi-search search-icon"></i>
            <input type="search" class="form-control" id="globalSearchInput" placeholder="Search tools, students, issues..." autocomplete="off" />
            <div class="global-search-results" id="globalSearchResults"></div>
          </div>
        </div>

        <div class="topbar-right">
          <div class="date-chip" title="Current Date">
            <i class="bi bi-calendar3 text-primary"></i>
            <span>${escapeHtml(formattedToday)}</span>
          </div>

          <div class="dropdown">
            <button class="notification-btn" type="button" data-bs-toggle="dropdown" aria-expanded="false" aria-label="Notifications">
              <i class="bi bi-bell fs-6"></i>
              ${alerts.length > 0 ? `<span class="notification-badge">${alerts.length}</span>` : ""}
            </button>
            <div class="dropdown-menu dropdown-menu-end shadow p-0" style="width: 310px; max-height: 360px; overflow-y: auto;">
              <div class="px-3 py-2 border-bottom bg-light d-flex justify-content-between align-items-center">
                <span class="fw-semibold small">Workshop Alerts</span>
                <span class="badge bg-primary rounded-pill">${alerts.length}</span>
              </div>
              ${alertItemsHtml}
            </div>
          </div>

          <div class="dropdown">
            <button class="user-pill border" type="button" data-bs-toggle="dropdown" aria-expanded="false">
              <span class="user-avatar">${escapeHtml(getInitials(session.name))}</span>
              <span class="user-meta text-start lh-sm">
                <span class="d-block fw-semibold small text-dark">${escapeHtml(session.name)}</span>
                <span class="d-block text-muted" style="font-size: 0.7rem;">${escapeHtml(session.role)}</span>
              </span>
              <i class="bi bi-chevron-down small text-muted ms-1"></i>
            </button>
            <ul class="dropdown-menu dropdown-menu-end shadow">
              <li class="px-3 py-2 border-bottom">
                <div class="fw-semibold small">${escapeHtml(session.name)}</div>
                <div class="text-muted" style="font-size: 0.75rem;">${escapeHtml(session.role)} • ${escapeHtml(session.department || "Workshop")}</div>
              </li>
              <li><a class="dropdown-item small py-2" href="dashboard.html"><i class="bi bi-speedometer2 me-2"></i>Dashboard</a></li>
              ${
                session.role === "Administrator"
                  ? `<li><a class="dropdown-item small py-2" href="settings.html"><i class="bi bi-gear me-2"></i>Settings</a></li>`
                  : ""
              }
              <li><hr class="dropdown-divider my-1" /></li>
              <li><button type="button" class="dropdown-item small py-2 text-danger" id="topbarLogoutBtn"><i class="bi bi-box-arrow-left me-2"></i>Logout</button></li>
            </ul>
          </div>
        </div>
      </header>
    `;
  }

  function wireGlobalSearch(session) {
    const input = document.getElementById("globalSearchInput");
    const box = document.getElementById("globalSearchResults");
    if (!input || !box) return;

    input.addEventListener("input", () => {
      const q = input.value.trim().toLowerCase();
      if (q.length < 2) {
        box.classList.remove("show");
        box.innerHTML = "";
        return;
      }

      const results = [];
      const tools = StorageService.getTools();
      tools
        .filter((t) => t.name.toLowerCase().includes(q) || t.id.toLowerCase().includes(q) || t.category.toLowerCase().includes(q))
        .slice(0, 4)
        .forEach((t) => {
          results.push({
            label: `${t.name} (${t.id})`,
            meta: `${t.availableQty}/${t.totalQty} avail`,
            href: `inventory.html?search=${encodeURIComponent(t.id)}`
          });
        });

      if (session.role !== "Student") {
        const students = StorageService.getStudents();
        students
          .filter((s) => s.name.toLowerCase().includes(q) || s.id.toLowerCase().includes(q))
          .slice(0, 3)
          .forEach((s) => {
            results.push({
              label: `${s.name} (${s.id})`,
              meta: "Student",
              href: `students.html?search=${encodeURIComponent(s.id)}`
            });
          });

        const issues = StorageService.getIssues();
        issues
          .filter((i) => i.issueId.toLowerCase().includes(q) || i.toolName.toLowerCase().includes(q))
          .slice(0, 3)
          .forEach((i) => {
            results.push({
              label: `${i.issueId} - ${i.toolName}`,
              meta: i.status,
              href: i.remainingQty > 0 ? `return-tools.html?issueId=${encodeURIComponent(i.issueId)}` : `issue-tools.html`
            });
          });
      }

      if (results.length === 0) {
        box.innerHTML = `<div class="p-3 text-muted small text-center">No matching records found.</div>`;
      } else {
        box.innerHTML = results
          .map(
            (r) => `
          <a href="${r.href}" class="search-result-item">
            <span class="fw-medium">${escapeHtml(r.label)}</span>
            <span class="badge badge-soft-primary">${escapeHtml(r.meta)}</span>
          </a>`
          )
          .join("");
      }
      box.classList.add("show");
    });

    document.addEventListener("click", (e) => {
      if (!input.contains(e.target) && !box.contains(e.target)) {
        box.classList.remove("show");
      }
    });
  }

  function wireSidebarToggle() {
    const toggleBtn = document.getElementById("sidebarToggleBtn");
    const backdrop = document.getElementById("sidebarBackdrop");

    if (localStorage.getItem("mw_sidebar_collapsed") === "true" && window.innerWidth >= 992) {
      document.body.classList.add("sidebar-collapsed");
    }

    if (toggleBtn) {
      toggleBtn.addEventListener("click", () => {
        if (window.innerWidth < 992) {
          document.body.classList.toggle("sidebar-mobile-open");
        } else {
          document.body.classList.toggle("sidebar-collapsed");
          localStorage.setItem(
            "mw_sidebar_collapsed",
            document.body.classList.contains("sidebar-collapsed") ? "true" : "false"
          );
        }
      });
    }

    if (backdrop) {
      backdrop.addEventListener("click", () => {
        document.body.classList.remove("sidebar-mobile-open");
      });
    }
  }

  function initPage(pageKey) {
    const session = StorageService.getSession();
    if (!session) {
      window.location.href = "../index.html";
      return null;
    }

    if (!canAccess(session.role, pageKey)) {
      sessionStorage.setItem("mw_flash_error", `Access restricted: "${session.role}" cannot open that module.`);
      window.location.href = "dashboard.html";
      return null;
    }

    const shell = document.getElementById("appShell");
    const mainContent = document.getElementById("pageMainContent");
    if (shell && mainContent) {
      const contentHtml = mainContent.innerHTML;
      shell.innerHTML = `
        ${renderSidebar(session, pageKey)}
        <div class="main-wrapper">
          ${renderTopbar(session)}
          <main class="page-content" id="pageMainContent">${contentHtml}</main>
        </div>
      `;
    }

    wireSidebarToggle();
    wireGlobalSearch(session);

    const logoutBtns = [document.getElementById("sidebarLogoutBtn"), document.getElementById("topbarLogoutBtn")];
    logoutBtns.forEach((btn) => {
      if (btn) btn.addEventListener("click", logout);
    });

    const flashErr = sessionStorage.getItem("mw_flash_error");
    if (flashErr) {
      sessionStorage.removeItem("mw_flash_error");
      showToast(flashErr, "warning");
    }

    return session;
  }

  global.App = {
    initPage,
    logout,
    showToast,
    escapeHtml,
    formatDate,
    getTodayISO,
    isOverdue,
    daysOverdue,
    canAccess
  };
})(window);
