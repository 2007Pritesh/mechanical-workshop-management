/**
 * ============================================================================
 * inventory.js - Tool Inventory CRUD, Search, Filter, Sort & Details
 * ============================================================================
 */

(function () {
  "use strict";

  const initialParams = new URLSearchParams(window.location.search);
  const session = App.initPage(initialParams.get("action") === "add" ? "add-tool" : "inventory");
  if (!session) return;

  const esc = App.escapeHtml;
  const isAdmin = session.role === "Administrator";

  const searchInput = document.getElementById("toolSearchInput");
  const categoryFilter = document.getElementById("toolCategoryFilter");
  const sortSelect = document.getElementById("toolSortSelect");
  const clearFiltersBtn = document.getElementById("clearFiltersBtn");
  const tableBody = document.getElementById("inventoryTableBody");

  const toolFormModalEl = document.getElementById("toolFormModal");
  const toolFormModal = new bootstrap.Modal(toolFormModalEl);
  const toolDetailsModal = new bootstrap.Modal(document.getElementById("toolDetailsModal"));

  const toolForm = document.getElementById("toolForm");
  const toolFormErrors = document.getElementById("toolFormErrors");
  const editOriginalToolId = document.getElementById("editOriginalToolId");
  const toolIdInput = document.getElementById("toolIdInput");
  const toolNameInput = document.getElementById("toolNameInput");
  const toolCategoryInput = document.getElementById("toolCategoryInput");
  const toolLocationInput = document.getElementById("toolLocationInput");
  const toolTotalQtyInput = document.getElementById("toolTotalQtyInput");
  const toolAvailableQtyInput = document.getElementById("toolAvailableQtyInput");
  const toolConditionInput = document.getElementById("toolConditionInput");
  const toolDescInput = document.getElementById("toolDescInput");
  const availableQtyHint = document.getElementById("availableQtyHint");

  function renderHeaderActions() {
    const container = document.getElementById("inventoryHeaderActions");
    if (!isAdmin) {
      container.innerHTML = `<span class="badge badge-soft-secondary align-self-center">View-Only Access (${esc(session.role)})</span>`;
      return;
    }
    container.innerHTML = `
      <button type="button" class="btn btn-navy btn-sm" id="openAddToolBtn">
        <i class="bi bi-plus-lg me-1"></i>Add New Tool
      </button>
    `;
    document.getElementById("openAddToolBtn").addEventListener("click", openAddModal);
  }

  function populateCategoryFilter(tools) {
    const current = categoryFilter.value || "ALL";
    const categories = [...new Set(tools.map((t) => t.category))].sort();
    categoryFilter.innerHTML =
      `<option value="ALL">All Categories</option>` +
      categories.map((c) => `<option value="${esc(c)}">${esc(c)}</option>`).join("");
    if (categories.includes(current)) {
      categoryFilter.value = current;
    }
  }

  function renderSummaryStrip(tools) {
    const totalUnits = tools.reduce((s, t) => s + Number(t.totalQty), 0);
    const availUnits = tools.reduce((s, t) => s + Number(t.availableQty), 0);
    const issuedUnits = tools.reduce((s, t) => s + Number(t.issuedQty), 0);
    const lowStock = tools.filter((t) => t.availableQty <= 2).length;

    document.getElementById("inventorySummaryStrip").innerHTML = `
      <div class="col-6 col-md-3">
        <div class="card-panel p-3">
          <div class="small text-muted fw-semibold">Tool Categories / Types</div>
          <div class="h4 fw-bold text-navy mb-0">${tools.length}</div>
        </div>
      </div>
      <div class="col-6 col-md-3">
        <div class="card-panel p-3">
          <div class="small text-muted fw-semibold">Total Stock Units</div>
          <div class="h4 fw-bold text-navy mb-0">${totalUnits}</div>
        </div>
      </div>
      <div class="col-6 col-md-3">
        <div class="card-panel p-3">
          <div class="small text-muted fw-semibold">Available Now</div>
          <div class="h4 fw-bold text-success mb-0">${availUnits}</div>
        </div>
      </div>
      <div class="col-6 col-md-3">
        <div class="card-panel p-3">
          <div class="small text-muted fw-semibold">Currently Issued / Low</div>
          <div class="h4 fw-bold text-primary mb-0">${issuedUnits} <small class="fs-6 text-warning">(${lowStock} low)</small></div>
        </div>
      </div>
    `;
  }

  function renderTable() {
    const allTools = StorageService.getTools();
    populateCategoryFilter(allTools);
    renderSummaryStrip(allTools);

    const q = searchInput.value.trim().toLowerCase();
    const cat = categoryFilter.value;
    const sortBy = sortSelect.value;

    let filtered = allTools.filter((t) => {
      const matchesCat = cat === "ALL" || t.category === cat;
      const matchesQ =
        !q ||
        t.id.toLowerCase().includes(q) ||
        t.name.toLowerCase().includes(q) ||
        t.category.toLowerCase().includes(q) ||
        (t.location || "").toLowerCase().includes(q) ||
        (t.description || "").toLowerCase().includes(q);
      return matchesCat && matchesQ;
    });

    filtered.sort((a, b) => {
      switch (sortBy) {
        case "name-asc":
          return a.name.localeCompare(b.name);
        case "avail-desc":
          return b.availableQty - a.availableQty;
        case "avail-asc":
          return a.availableQty - b.availableQty;
        case "total-desc":
          return b.totalQty - a.totalQty;
        case "id-asc":
        default:
          return a.id.localeCompare(b.id);
      }
    });

    document.getElementById("inventoryCountBadge").textContent = `${filtered.length} Tool(s)`;

    if (filtered.length === 0) {
      tableBody.innerHTML = `
        <tr>
          <td colspan="11" class="text-center text-muted py-4">
            No tools match your search or filter criteria.
          </td>
        </tr>`;
      return;
    }

    tableBody.innerHTML = filtered
      .map((t) => {
        const availBadge =
          t.availableQty === 0
            ? "badge-soft-danger"
            : t.availableQty <= 2
            ? "badge-soft-warning"
            : "badge-soft-success";

        const condBadge =
          t.condition === "Good"
            ? "badge-soft-success"
            : t.condition === "Fair"
            ? "badge-soft-warning"
            : "badge-soft-danger";

        return `
        <tr>
          <td class="fw-semibold text-nowrap">${esc(t.id)}</td>
          <td>
            <div class="fw-semibold text-dark">${esc(t.name)}</div>
            <small class="text-muted text-truncate d-inline-block" style="max-width: 210px;">${esc(t.description || "")}</small>
          </td>
          <td><span class="badge badge-soft-secondary">${esc(t.category)}</span></td>
          <td class="fw-semibold">${t.totalQty}</td>
          <td><span class="badge ${availBadge}">${t.availableQty}</span></td>
          <td>${t.issuedQty}</td>
          <td>${t.damagedQty > 0 ? `<span class="text-warning fw-semibold">${t.damagedQty}</span>` : 0}</td>
          <td>${t.missingQty > 0 ? `<span class="text-danger fw-semibold">${t.missingQty}</span>` : 0}</td>
          <td class="text-nowrap small">${esc(t.location)}</td>
          <td><span class="badge ${condBadge}">${esc(t.condition)}</span></td>
          <td class="text-end text-nowrap">
            <button type="button" class="btn btn-sm btn-outline-primary me-1" data-action="view" data-id="${esc(t.id)}" title="View Details">
              <i class="bi bi-eye"></i>
            </button>
            ${
              isAdmin
                ? `
              <button type="button" class="btn btn-sm btn-outline-secondary me-1" data-action="edit" data-id="${esc(t.id)}" title="Edit Tool">
                <i class="bi bi-pencil"></i>
              </button>
              <button type="button" class="btn btn-sm btn-outline-danger" data-action="delete" data-id="${esc(t.id)}" title="Delete Tool">
                <i class="bi bi-trash"></i>
              </button>`
                : ""
            }
          </td>
        </tr>`;
      })
      .join("");
  }

  function openAddModal() {
    if (!isAdmin) return;
    toolForm.reset();
    toolFormErrors.classList.add("d-none");
    editOriginalToolId.value = "";
    document.getElementById("toolModalTitle").textContent = "Add New Workshop Tool";
    toolIdInput.value = StorageService.generateToolId();
    toolIdInput.readOnly = false;
    toolTotalQtyInput.value = 10;
    toolAvailableQtyInput.value = 10;
    toolAvailableQtyInput.readOnly = false;
    availableQtyHint.textContent = "Cannot exceed Total Quantity.";
    toolConditionInput.value = "Good";
    toolFormModal.show();
  }

  function openEditModal(toolId) {
    if (!isAdmin) return;
    const tool = StorageService.getTools().find((t) => t.id === toolId);
    if (!tool) return;

    toolFormErrors.classList.add("d-none");
    editOriginalToolId.value = tool.id;
    document.getElementById("toolModalTitle").textContent = `Edit Tool (${tool.id})`;
    toolIdInput.value = tool.id;
    toolIdInput.readOnly = true; // keep ID stable when active references exist
    toolNameInput.value = tool.name;
    toolCategoryInput.value = tool.category;
    toolLocationInput.value = tool.location;
    toolTotalQtyInput.value = tool.totalQty;
    toolAvailableQtyInput.value = tool.availableQty;
    toolAvailableQtyInput.readOnly = true;
    availableQtyHint.textContent = `Auto-calculated: Total - (Issued ${tool.issuedQty} + Damaged ${tool.damagedQty} + Missing ${tool.missingQty}).`;
    toolConditionInput.value = tool.condition;
    toolDescInput.value = tool.description || "";
    toolFormModal.show();
  }

  function openDetailsModal(toolId) {
    const tool = StorageService.getTools().find((t) => t.id === toolId);
    if (!tool) return;

    const activeIssues = StorageService.getIssues().filter(
      (i) => i.toolId === tool.id && i.remainingQty > 0
    );

    const pctAvail = tool.totalQty > 0 ? Math.round((tool.availableQty / tool.totalQty) * 100) : 0;

    document.getElementById("detailsModalTitle").textContent = `${tool.name} (${tool.id})`;
    document.getElementById("toolDetailsBody").innerHTML = `
      <div class="mb-3">
        <span class="badge badge-soft-primary me-1">${esc(tool.category)}</span>
        <span class="badge badge-soft-secondary">${esc(tool.location)}</span>
      </div>
      <p class="small text-secondary">${esc(tool.description || "No description provided.")}</p>

      <div class="mb-3">
        <div class="d-flex justify-content-between small mb-1">
          <span class="fw-semibold">Stock Availability</span>
          <span>${tool.availableQty} of ${tool.totalQty} available (${pctAvail}%)</span>
        </div>
        <div class="progress" style="height: 8px;">
          <div class="progress-bar bg-success" style="width: ${pctAvail}%"></div>
        </div>
      </div>

      <div class="row g-2 text-center mb-3">
        <div class="col-3"><div class="p-2 bg-light rounded"><div class="small text-muted">Total</div><div class="fw-bold">${tool.totalQty}</div></div></div>
        <div class="col-3"><div class="p-2 bg-light rounded"><div class="small text-muted">Avail</div><div class="fw-bold text-success">${tool.availableQty}</div></div></div>
        <div class="col-3"><div class="p-2 bg-light rounded"><div class="small text-muted">Issued</div><div class="fw-bold text-primary">${tool.issuedQty}</div></div></div>
        <div class="col-3"><div class="p-2 bg-light rounded"><div class="small text-muted">Dmg/Msg</div><div class="fw-bold text-danger">${tool.damagedQty + tool.missingQty}</div></div></div>
      </div>

      <h6 class="small fw-bold text-uppercase text-muted">Active Issue Records (${activeIssues.length})</h6>
      ${
        activeIssues.length === 0
          ? `<p class="small text-muted mb-0">No active issues for this tool.</p>`
          : `<ul class="list-group list-group-flush small">
              ${activeIssues
                .map(
                  (i) => `
                <li class="list-group-item px-0 d-flex justify-content-between">
                  <span><strong>${esc(i.studentName)}</strong> (${esc(i.issueId)})</span>
                  <span>Qty: ${i.remainingQty} • Due ${esc(App.formatDate(i.expectedReturnDate))}</span>
                </li>`
                )
                .join("")}
            </ul>`
      }
    `;
    toolDetailsModal.show();
  }

  function deleteTool(toolId) {
    if (!isAdmin) return;
    const tools = StorageService.getTools();
    const tool = tools.find((t) => t.id === toolId);
    if (!tool) return;

    const hasActiveIssue = StorageService.getIssues().some(
      (i) => i.toolId === toolId && Number(i.remainingQty) > 0
    );

    if (tool.issuedQty > 0 || hasActiveIssue) {
      App.showToast(`Cannot delete "${tool.name}" because it has active issued units.`, "danger");
      return;
    }

    if (!window.confirm(`Are you sure you want to delete "${tool.name}" (${tool.id}) from inventory?`)) {
      return;
    }

    const updated = tools.filter((t) => t.id !== toolId);
    StorageService.saveTools(updated);
    StorageService.addLog("TOOL", `Deleted tool ${tool.name} (${tool.id}) from inventory.`);
    App.showToast(`Tool "${tool.name}" deleted.`, "success");
    renderTable();
  }

  // Keep Available Qty synced automatically when adding/editing Total Qty
  toolTotalQtyInput.addEventListener("input", () => {
    const total = parseInt(toolTotalQtyInput.value || "0", 10);
    const origId = editOriginalToolId.value;
    if (!origId) {
      toolAvailableQtyInput.value = Number.isNaN(total) ? 0 : Math.max(0, total);
    } else {
      const existing = StorageService.getTools().find((t) => t.id === origId);
      if (existing) {
        const locked = existing.issuedQty + existing.damagedQty + existing.missingQty;
        toolAvailableQtyInput.value = total - locked;
      }
    }
  });

  toolForm.addEventListener("submit", (e) => {
    e.preventDefault();
    if (!isAdmin) return;
    toolFormErrors.classList.add("d-none");

    const origId = editOriginalToolId.value;
    const isEdit = Boolean(origId);
    const tools = StorageService.getTools();
    const existing = isEdit ? tools.find((t) => t.id === origId) : null;

    const totalQty = parseInt(toolTotalQtyInput.value, 10);
    let availableQty = parseInt(toolAvailableQtyInput.value, 10);

    if (isEdit && existing) {
      const locked = existing.issuedQty + existing.damagedQty + existing.missingQty;
      availableQty = totalQty - locked;
      if (availableQty < 0) {
        toolFormErrors.innerHTML = `Total Quantity cannot be less than currently issued + damaged + missing units (${locked}).`;
        toolFormErrors.classList.remove("d-none");
        return;
      }
    }

    const candidate = {
      id: toolIdInput.value.trim().toUpperCase(),
      name: toolNameInput.value.trim(),
      category: toolCategoryInput.value.trim(),
      description: toolDescInput.value.trim(),
      totalQty,
      availableQty,
      issuedQty: existing ? existing.issuedQty : 0,
      damagedQty: existing ? existing.damagedQty : 0,
      missingQty: existing ? existing.missingQty : 0,
      location: toolLocationInput.value.trim(),
      condition: toolConditionInput.value
    };

    const result = Validator.validateTool(candidate, tools, isEdit, origId);
    if (!result.valid) {
      toolFormErrors.innerHTML = result.errors.map((err) => `<div>• ${esc(err)}</div>`).join("");
      toolFormErrors.classList.remove("d-none");
      return;
    }

    if (isEdit) {
      const idx = tools.findIndex((t) => t.id === origId);
      tools[idx] = candidate;
      StorageService.saveTools(tools);
      StorageService.addLog("TOOL", `Updated tool details for ${candidate.name} (${candidate.id}).`);
      App.showToast(`Tool "${candidate.name}" updated successfully.`);
    } else {
      tools.push(candidate);
      StorageService.saveTools(tools);
      StorageService.addLog("TOOL", `Added new tool ${candidate.name} (${candidate.id}), Qty: ${candidate.totalQty}.`);
      App.showToast(`New tool "${candidate.name}" added to inventory.`);
    }

    toolFormModal.hide();
    renderTable();
  });

  tableBody.addEventListener("click", (e) => {
    const btn = e.target.closest("button[data-action]");
    if (!btn) return;
    const action = btn.dataset.action;
    const id = btn.dataset.id;

    if (action === "view") openDetailsModal(id);
    if (action === "edit") openEditModal(id);
    if (action === "delete") deleteTool(id);
  });

  searchInput.addEventListener("input", renderTable);
  categoryFilter.addEventListener("change", renderTable);
  sortSelect.addEventListener("change", renderTable);
  clearFiltersBtn.addEventListener("click", () => {
    searchInput.value = "";
    categoryFilter.value = "ALL";
    sortSelect.value = "id-asc";
    renderTable();
  });

  renderHeaderActions();

  // Check URL query parameters (?search=... or ?action=add)
  const params = new URLSearchParams(window.location.search);
  if (params.get("search")) {
    searchInput.value = params.get("search");
  }

  renderTable();

  if (params.get("action") === "add" && isAdmin) {
    openAddModal();
  }
})();
