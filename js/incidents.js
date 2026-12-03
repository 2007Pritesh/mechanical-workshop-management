/**
 * ============================================================================
 * incidents.js - Shared Controller for Damaged Tools & Missing Tools Pages
 * ============================================================================
 */

(function () {
  "use strict";

  const incidentType = document.body.dataset.incidentType; // "DAMAGED" or "MISSING"
  const pageKey = incidentType === "DAMAGED" ? "damaged" : "missing";
  const session = App.initPage(pageKey);
  if (!session) return;

  const esc = App.escapeHtml;
  const isAdmin = session.role === "Administrator";

  const searchInput = document.getElementById("incidentSearchInput");
  const statusFilter = document.getElementById("incidentStatusFilter");
  const tableBody = document.getElementById("incidentTableBody");
  const countBadge = document.getElementById("incidentCountBadge");
  const reportIncidentBtn = document.getElementById("reportIncidentBtn");

  const incidentModal = new bootstrap.Modal(document.getElementById("incidentFormModal"));
  const incidentForm = document.getElementById("incidentForm");
  const incidentFormErrors = document.getElementById("incidentFormErrors");
  const incidentToolSelect = document.getElementById("incidentToolSelect");
  const incidentQtyInput = document.getElementById("incidentQtyInput");
  const incidentDateInput = document.getElementById("incidentDateInput");
  const incidentDescInput = document.getElementById("incidentDescInput");

  const statusOptions =
    incidentType === "DAMAGED"
      ? ["Under Repair", "Repaired & Restored", "Scrapped / Written Off"]
      : ["Reported Missing", "Under Investigation", "Found & Restored", "Replaced"];

  function populateStatusFilter() {
    statusFilter.innerHTML =
      `<option value="ALL">All Statuses</option>` +
      statusOptions.map((s) => `<option value="${esc(s)}">${esc(s)}</option>`).join("");
  }

  function populateToolDropdown() {
    const tools = StorageService.getTools();
    incidentToolSelect.innerHTML =
      `<option value="">-- Choose tool from inventory --</option>` +
      tools
        .map(
          (t) =>
            `<option value="${esc(t.id)}">${esc(t.name)} (${esc(t.id)}) — ${t.availableQty} available</option>`
        )
        .join("");
  }

  function renderTable() {
    const allIncidents = StorageService.getIncidents().filter((i) => i.type === incidentType);
    const q = searchInput.value.trim().toLowerCase();
    const status = statusFilter.value;

    const filtered = [...allIncidents].reverse().filter((item) => {
      const matchStatus = status === "ALL" || item.status === status;
      const matchQ =
        !q ||
        item.toolId.toLowerCase().includes(q) ||
        item.toolName.toLowerCase().includes(q) ||
        (item.studentName || "").toLowerCase().includes(q) ||
        (item.issueId || "").toLowerCase().includes(q) ||
        (item.description || "").toLowerCase().includes(q);
      return matchStatus && matchQ;
    });

    const totalQty = filtered.reduce((sum, item) => sum + Number(item.quantity), 0);
    countBadge.textContent = `${filtered.length} Record(s) • ${totalQty} Unit(s)`;

    if (filtered.length === 0) {
      tableBody.innerHTML = `
        <tr>
          <td colspan="9" class="text-center text-muted py-4 small">
            No ${incidentType.toLowerCase()} tool records match your filter.
          </td>
        </tr>`;
      return;
    }

    tableBody.innerHTML = filtered
      .map((item) => {
        const isResolved =
          item.status === "Repaired & Restored" ||
          item.status === "Found & Restored" ||
          item.status === "Replaced";
        const badgeTone = isResolved
          ? "badge-soft-success"
          : incidentType === "DAMAGED"
          ? "badge-soft-warning"
          : "badge-soft-danger";

        const actionHtml =
          isAdmin && !isResolved
            ? `<select class="form-select form-select-sm status-updater" data-id="${esc(item.incidentId)}" style="min-width: 155px;">
                ${statusOptions
                  .map(
                    (opt) =>
                      `<option value="${esc(opt)}" ${opt === item.status ? "selected" : ""}>${esc(opt)}</option>`
                  )
                  .join("")}
              </select>`
            : `<span class="badge ${badgeTone}">${esc(item.status)}</span>`;

        return `
        <tr>
          <td class="fw-semibold">${esc(item.toolId)}</td>
          <td class="fw-semibold text-dark">${esc(item.toolName)}</td>
          <td><span class="badge ${incidentType === "DAMAGED" ? "badge-soft-warning" : "badge-soft-danger"}">${item.quantity}</span></td>
          <td>${esc(item.studentName || "Workshop Inspection")}</td>
          <td>${esc(item.issueId || "-")}</td>
          <td class="text-nowrap">${esc(App.formatDate(item.dateReported))}</td>
          <td class="small">${esc(item.description)}</td>
          <td><span class="badge ${badgeTone}">${esc(item.status)}</span></td>
          <td class="text-end">${actionHtml}</td>
        </tr>`;
      })
      .join("");
  }

  // Handle direct workshop damage / missing reporting
  if (reportIncidentBtn) {
    if (!isAdmin && session.role !== "Workshop Staff") {
      reportIncidentBtn.classList.add("d-none");
    }
    reportIncidentBtn.addEventListener("click", () => {
      incidentForm.reset();
      incidentFormErrors.classList.add("d-none");
      populateToolDropdown();
      incidentDateInput.value = StorageService.getRelativeDateISO(0);
      incidentQtyInput.value = 1;
      incidentModal.show();
    });
  }

  incidentForm.addEventListener("submit", (e) => {
    e.preventDefault();
    incidentFormErrors.classList.add("d-none");

    const tools = StorageService.getTools();
    const toolIdx = tools.findIndex((t) => t.id === incidentToolSelect.value);
    const tool = toolIdx >= 0 ? tools[toolIdx] : null;
    const qty = parseInt(incidentQtyInput.value, 10);
    const dateReported = incidentDateInput.value;
    const description = incidentDescInput.value.trim();

    const errors = [];
    if (!tool) errors.push("Please select a tool.");
    if (!Number.isInteger(qty) || qty <= 0) {
      errors.push("Quantity must be a positive whole number.");
    } else if (tool && qty > tool.availableQty) {
      errors.push(`Cannot mark ${qty} unit(s): only ${tool.availableQty} available in stock.`);
    }
    if (!dateReported) errors.push("Date Reported is required.");
    if (!description) errors.push("Please enter a brief description.");

    if (errors.length > 0) {
      incidentFormErrors.innerHTML = errors.map((err) => `<div>• ${esc(err)}</div>`).join("");
      incidentFormErrors.classList.remove("d-none");
      return;
    }

    tools[toolIdx].availableQty -= qty;
    if (incidentType === "DAMAGED") {
      tools[toolIdx].damagedQty += qty;
    } else {
      tools[toolIdx].missingQty += qty;
    }

    const incidents = StorageService.getIncidents();
    const newIncident = {
      incidentId: StorageService.generateIncidentId(),
      type: incidentType,
      toolId: tool.id,
      toolName: tool.name,
      quantity: qty,
      studentName: "Workshop Inspection",
      studentId: "",
      issueId: "-",
      dateReported,
      description,
      status: incidentType === "DAMAGED" ? "Under Repair" : "Reported Missing"
    };

    incidents.push(newIncident);
    StorageService.saveTools(tools);
    StorageService.saveIncidents(incidents);
    StorageService.addLog(
      incidentType,
      `Reported ${qty}x ${tool.name} as ${incidentType.toLowerCase()} (${description}).`
    );

    App.showToast(`Recorded ${qty}x ${tool.name} under ${incidentType.toLowerCase()} tools.`);
    incidentModal.hide();
    renderTable();
  });

  tableBody.addEventListener("change", (e) => {
    const sel = e.target.closest(".status-updater");
    if (!sel || !isAdmin) return;

    const incId = sel.dataset.id;
    const newStatus = sel.value;
    const incidents = StorageService.getIncidents();
    const idx = incidents.findIndex((i) => i.incidentId === incId);
    if (idx < 0) return;

    const item = incidents[idx];
    const tools = StorageService.getTools();
    const tIdx = tools.findIndex((t) => t.id === item.toolId);

    // If restored back to service, update tool quantities cleanly
    if ((newStatus === "Repaired & Restored" || newStatus === "Found & Restored") && tIdx >= 0) {
      if (item.type === "DAMAGED" && tools[tIdx].damagedQty >= item.quantity) {
        tools[tIdx].damagedQty -= item.quantity;
        tools[tIdx].availableQty += item.quantity;
      } else if (item.type === "MISSING" && tools[tIdx].missingQty >= item.quantity) {
        tools[tIdx].missingQty -= item.quantity;
        tools[tIdx].availableQty += item.quantity;
      }
      StorageService.saveTools(tools);
      StorageService.addLog("TOOL", `Restored ${item.quantity}x ${item.toolName} back to available inventory.`);
    } else if (newStatus === "Replaced" && tIdx >= 0) {
      if (item.type === "MISSING" && tools[tIdx].missingQty >= item.quantity) {
        tools[tIdx].missingQty -= item.quantity;
        tools[tIdx].availableQty += item.quantity;
      }
      StorageService.saveTools(tools);
      StorageService.addLog("TOOL", `Replaced ${item.quantity}x missing ${item.toolName} in inventory.`);
    }

    incidents[idx].status = newStatus;
    StorageService.saveIncidents(incidents);
    App.showToast(`Updated ${item.toolName} status to "${newStatus}".`);
    renderTable();
  });

  searchInput.addEventListener("input", renderTable);
  statusFilter.addEventListener("change", renderTable);

  populateStatusFilter();
  renderTable();
})();
