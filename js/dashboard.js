/**
 * ============================================================================
 * dashboard.js - Live Statistics, Chart.js Availability & Overdue Tracking
 * ============================================================================
 */

(function () {
  "use strict";

  const session = App.initPage("dashboard");
  if (!session) return;

  const esc = App.escapeHtml;
  let availabilityChart = null;
  let currentChartMode = "status";

  function renderQuickActions() {
    const container = document.getElementById("dashboardQuickActions");
    if (!container) return;

    if (session.role === "Student") {
      container.innerHTML = `
        <a href="inventory.html" class="btn btn-outline-primary btn-sm">
          <i class="bi bi-search me-1"></i>Browse Workshop Tools
        </a>
      `;
      return;
    }

    let html = `
      <a href="issue-tools.html" class="btn btn-navy btn-sm">
        <i class="bi bi-box-arrow-up-right me-1"></i>Issue Tool
      </a>
      <a href="return-tools.html" class="btn btn-outline-primary btn-sm">
        <i class="bi bi-box-arrow-in-down-left me-1"></i>Return Tool
      </a>
    `;

    if (session.role === "Administrator") {
      html += `
        <a href="inventory.html?action=add" class="btn btn-outline-secondary btn-sm">
          <i class="bi bi-plus-lg me-1"></i>Add New Tool
        </a>
      `;
    }
    container.innerHTML = html;
  }

  function renderAdminStaffDashboard() {
    document.getElementById("adminStaffDashboard").classList.remove("d-none");

    const tools = StorageService.getTools();
    const issues = StorageService.getIssues();
    const logs = StorageService.getLogs();

    const totals = tools.reduce(
      (acc, t) => {
        acc.total += Number(t.totalQty) || 0;
        acc.available += Number(t.availableQty) || 0;
        acc.issued += Number(t.issuedQty) || 0;
        acc.damaged += Number(t.damagedQty) || 0;
        acc.missing += Number(t.missingQty) || 0;
        return acc;
      },
      { total: 0, available: 0, issued: 0, damaged: 0, missing: 0 }
    );

    const cards = [
      {
        label: "Total Tools",
        value: totals.total,
        sub: `${tools.length} tool types`,
        icon: "bi-tools",
        tone: "stat-icon-navy"
      },
      {
        label: "Available Tools",
        value: totals.available,
        sub: "Ready to issue",
        icon: "bi-check2-circle",
        tone: "stat-icon-green"
      },
      {
        label: "Issued Tools",
        value: totals.issued,
        sub: `${issues.filter((i) => i.remainingQty > 0).length} active record(s)`,
        icon: "bi-box-arrow-up-right",
        tone: "stat-icon-blue"
      },
      {
        label: "Damaged Tools",
        value: totals.damaged,
        sub: "Needs repair/check",
        icon: "bi-wrench-adjustable",
        tone: "stat-icon-amber"
      },
      {
        label: "Missing Tools",
        value: totals.missing,
        sub: "Audit flagged",
        icon: "bi-exclamation-triangle",
        tone: "stat-icon-red"
      }
    ];

    document.getElementById("statsCardsRow").innerHTML = cards
      .map(
        (c) => `
      <div class="col-6 col-md-4 col-xl">
        <div class="stat-card">
          <div>
            <div class="stat-label">${esc(c.label)}</div>
            <div class="stat-value">${c.value}</div>
            <div class="stat-sub">${esc(c.sub)}</div>
          </div>
          <div class="stat-icon ${c.tone}">
            <i class="bi ${c.icon}"></i>
          </div>
        </div>
      </div>`
      )
      .join("");

    renderChart(tools, totals);
    renderRecentActivities(logs);
    renderOverdueReturns(issues);
    renderRecentlyIssued(issues);
  }

  function renderChart(tools, totals) {
    const canvas = document.getElementById("toolAvailabilityChart");
    if (!canvas || typeof Chart === "undefined") return;

    if (availabilityChart) {
      availabilityChart.destroy();
    }

    if (currentChartMode === "status") {
      availabilityChart = new Chart(canvas, {
        type: "doughnut",
        data: {
          labels: ["Available", "Issued", "Damaged", "Missing"],
          datasets: [
            {
              data: [totals.available, totals.issued, totals.damaged, totals.missing],
              backgroundColor: ["#16a34a", "#2563eb", "#d97706", "#dc2626"],
              borderWidth: 2,
              borderColor: "#ffffff"
            }
          ]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          cutout: "62%",
          plugins: {
            legend: {
              position: "bottom",
              labels: { usePointStyle: true, padding: 16 }
            }
          }
        }
      });
    } else {
      const categoryMap = {};
      tools.forEach((t) => {
        if (!categoryMap[t.category]) {
          categoryMap[t.category] = { available: 0, issued: 0 };
        }
        categoryMap[t.category].available += Number(t.availableQty) || 0;
        categoryMap[t.category].issued += Number(t.issuedQty) || 0;
      });

      const labels = Object.keys(categoryMap);
      availabilityChart = new Chart(canvas, {
        type: "bar",
        data: {
          labels,
          datasets: [
            {
              label: "Available",
              data: labels.map((l) => categoryMap[l].available),
              backgroundColor: "#16a34a",
              borderRadius: 4
            },
            {
              label: "Issued",
              data: labels.map((l) => categoryMap[l].issued),
              backgroundColor: "#2563eb",
              borderRadius: 4
            }
          ]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          scales: {
            y: { beginAtZero: true, ticks: { precision: 0 } }
          },
          plugins: {
            legend: { position: "bottom" }
          }
        }
      });
    }
  }

  function renderRecentActivities(logs) {
    const container = document.getElementById("recentActivitiesList");
    if (!logs || logs.length === 0) {
      container.innerHTML = `<p class="text-muted small text-center my-4">No recent activities logged yet.</p>`;
      return;
    }

    const iconMap = {
      TOOL: { icon: "bi-tools", bg: "bg-primary bg-opacity-10 text-primary" },
      ISSUE: { icon: "bi-box-arrow-up-right", bg: "bg-info bg-opacity-10 text-info" },
      RETURN: { icon: "bi-box-arrow-in-down-left", bg: "bg-success bg-opacity-10 text-success" },
      DAMAGED: { icon: "bi-wrench-adjustable", bg: "bg-warning bg-opacity-10 text-warning" },
      MISSING: { icon: "bi-exclamation-triangle", bg: "bg-danger bg-opacity-10 text-danger" },
      STUDENT: { icon: "bi-person-plus", bg: "bg-secondary bg-opacity-10 text-secondary" }
    };

    container.innerHTML = logs
      .slice(0, 10)
      .map((log) => {
        const meta = iconMap[log.type] || iconMap.TOOL;
        return `
        <div class="activity-item">
          <div class="activity-dot ${meta.bg}">
            <i class="bi ${meta.icon}"></i>
          </div>
          <div class="flex-grow-1">
            <div class="small fw-medium text-dark">${esc(log.message)}</div>
            <div class="text-muted" style="font-size: 0.75rem;">${esc(log.timestamp)}</div>
          </div>
        </div>`;
      })
      .join("");
  }

  function renderOverdueReturns(issues) {
    const overdue = issues.filter((i) => App.isOverdue(i.expectedReturnDate, i.remainingQty));
    document.getElementById("overdueCountBadge").textContent = overdue.length;
    const tbody = document.getElementById("overdueTableBody");

    if (overdue.length === 0) {
      tbody.innerHTML = `
        <tr>
          <td colspan="5" class="text-center text-muted py-4 small">
            <i class="bi bi-check-circle text-success me-1"></i>No overdue tool returns!
          </td>
        </tr>`;
      return;
    }

    tbody.innerHTML = overdue
      .map(
        (i) => `
      <tr class="table-danger bg-opacity-25">
        <td>
          <div class="fw-semibold">${esc(i.studentName)}</div>
          <small class="text-muted">${esc(i.studentId)}</small>
        </td>
        <td>
          <div>${esc(i.toolName)}</div>
          <small class="text-muted">Rem: ${i.remainingQty}</small>
        </td>
        <td>${esc(App.formatDate(i.expectedReturnDate))}</td>
        <td><span class="badge bg-danger">${App.daysOverdue(i.expectedReturnDate)}d late</span></td>
        <td>
          <a href="return-tools.html?issueId=${encodeURIComponent(i.issueId)}" class="btn btn-sm btn-outline-danger">
            Return
          </a>
        </td>
      </tr>`
      )
      .join("");
  }

  function renderRecentlyIssued(issues) {
    const tbody = document.getElementById("recentlyIssuedTableBody");
    const activeOrRecent = [...issues].slice(-6).reverse();

    if (activeOrRecent.length === 0) {
      tbody.innerHTML = `<tr><td colspan="5" class="text-center text-muted py-4 small">No issue records yet.</td></tr>`;
      return;
    }

    tbody.innerHTML = activeOrRecent
      .map((i) => {
        const overdue = App.isOverdue(i.expectedReturnDate, i.remainingQty);
        return `
        <tr>
          <td>
            <div class="fw-semibold">${esc(i.studentName)}</div>
            <small class="text-muted">${esc(i.issueId)}</small>
          </td>
          <td>${esc(i.toolName)}</td>
          <td><span class="badge badge-soft-primary">${i.quantity}</span></td>
          <td>${esc(App.formatDate(i.issueDate))}</td>
          <td>
            <span class="${overdue ? "text-danger fw-semibold" : ""}">
              ${esc(App.formatDate(i.expectedReturnDate))}
            </span>
          </td>
        </tr>`;
      })
      .join("");
  }

  function renderStudentDashboard() {
    document.getElementById("studentDashboard").classList.remove("d-none");
    document.getElementById("dashboardTitle").textContent = `Welcome, ${session.name}`;
    document.getElementById("dashboardSubtitle").textContent = `Student Portal • ID: ${session.studentId} • Track your issued tools and return dates.`;

    const issues = StorageService.getIssues().filter(
      (i) => i.studentId.toUpperCase() === (session.studentId || "").toUpperCase()
    );
    const returns = StorageService.getReturns().filter(
      (r) => r.studentId.toUpperCase() === (session.studentId || "").toUpperCase()
    );
    const tools = StorageService.getTools();

    const activeIssues = issues.filter((i) => i.remainingQty > 0);
    const totalRemainingQty = activeIssues.reduce((sum, i) => sum + Number(i.remainingQty), 0);
    const overdueCount = activeIssues.filter((i) => App.isOverdue(i.expectedReturnDate, i.remainingQty)).length;
    const totalAvailWorkshop = tools.reduce((sum, t) => sum + Number(t.availableQty), 0);

    const cards = [
      { label: "Currently Issued", value: totalRemainingQty, sub: `${activeIssues.length} active issue(s)`, icon: "bi-tools", tone: "stat-icon-blue" },
      { label: "Overdue Tools", value: overdueCount, sub: "Return immediately if > 0", icon: "bi-exclamation-triangle", tone: "stat-icon-red" },
      { label: "Completed Returns", value: returns.length, sub: "Logged return entries", icon: "bi-check2-circle", tone: "stat-icon-green" },
      { label: "Workshop Available", value: totalAvailWorkshop, sub: "Tools in stock", icon: "bi-box-seam", tone: "stat-icon-navy" }
    ];

    document.getElementById("studentStatsRow").innerHTML = cards
      .map(
        (c) => `
      <div class="col-6 col-lg-3">
        <div class="stat-card">
          <div>
            <div class="stat-label">${esc(c.label)}</div>
            <div class="stat-value">${c.value}</div>
            <div class="stat-sub">${esc(c.sub)}</div>
          </div>
          <div class="stat-icon ${c.tone}"><i class="bi ${c.icon}"></i></div>
        </div>
      </div>`
      )
      .join("");

    const activeBody = document.getElementById("studentActiveIssuesBody");
    if (activeIssues.length === 0) {
      activeBody.innerHTML = `<tr><td colspan="6" class="text-center text-muted py-4 small">You currently have no unreturned tools.</td></tr>`;
    } else {
      activeBody.innerHTML = activeIssues
        .map((i) => {
          const overdue = App.isOverdue(i.expectedReturnDate, i.remainingQty);
          return `
          <tr>
            <td class="fw-semibold">${esc(i.issueId)}</td>
            <td>${esc(i.toolName)}</td>
            <td>${i.remainingQty} of ${i.quantity}</td>
            <td>${esc(App.formatDate(i.issueDate))}</td>
            <td>${esc(App.formatDate(i.expectedReturnDate))}</td>
            <td>
              ${
                overdue
                  ? `<span class="badge bg-danger">Overdue (${App.daysOverdue(i.expectedReturnDate)}d)</span>`
                  : `<span class="badge badge-soft-primary">${esc(i.status)}</span>`
              }
            </td>
          </tr>`;
        })
        .join("");
    }

    const histBody = document.getElementById("studentHistoryBody");
    if (issues.length === 0) {
      histBody.innerHTML = `<tr><td colspan="4" class="text-center text-muted py-4 small">No tool issue history yet.</td></tr>`;
    } else {
      histBody.innerHTML = [...issues]
        .reverse()
        .map((i) => {
          const badgeClass =
            i.status === "Returned"
              ? "badge-soft-success"
              : i.status === "Partially Returned"
              ? "badge-soft-warning"
              : "badge-soft-primary";
          return `
          <tr>
            <td class="fw-semibold">${esc(i.issueId)}</td>
            <td>${esc(i.toolName)}</td>
            <td>${i.quantity}</td>
            <td>
              <span class="badge ${badgeClass}">${esc(i.status)}</span>
              <div class="text-muted" style="font-size: 0.72rem;">${esc(App.formatDate(i.issueDate))}</div>
            </td>
          </tr>`;
        })
        .join("");
    }
  }

  // Event listeners for Chart toggle
  const statusBtn = document.getElementById("chartStatusBtn");
  const categoryBtn = document.getElementById("chartCategoryBtn");
  if (statusBtn && categoryBtn) {
    statusBtn.addEventListener("click", () => {
      currentChartMode = "status";
      statusBtn.classList.add("active");
      categoryBtn.classList.remove("active");
      renderAdminStaffDashboard();
    });
    categoryBtn.addEventListener("click", () => {
      currentChartMode = "category";
      categoryBtn.classList.add("active");
      statusBtn.classList.remove("active");
      renderAdminStaffDashboard();
    });
  }

  renderQuickActions();
  if (session.role === "Student") {
    renderStudentDashboard();
  } else {
    renderAdminStaffDashboard();
  }
})();
