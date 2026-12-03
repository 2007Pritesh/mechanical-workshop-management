/**
 * ============================================================================
 * returns.js - Active Returns, Partial Return Support & Condition Routing
 * ============================================================================
 */

(function () {
  "use strict";

  const session = App.initPage("returns");
  if (!session) return;

  const esc = App.escapeHtml;

  const activeIssueSearch = document.getElementById("activeIssueSearch");
  const activeIssuesBody = document.getElementById("activeIssuesTableBody");
  const returnIssueSelect = document.getElementById("returnIssueSelect");
  const selectedIssueBadge = document.getElementById("selectedIssueBadge");
  const selectedIssueSummary = document.getElementById("selectedIssueSummary");
  const returnQtyInput = document.getElementById("returnQtyInput");
  const returnQtyHint = document.getElementById("returnQtyHint");
  const returnDateInput = document.getElementById("returnDateInput");
  const returnConditionSelect = document.getElementById("returnConditionSelect");
  const returnRemarksInput = document.getElementById("returnRemarksInput");
  const returnForm = document.getElementById("returnForm");
  const returnFormErrors = document.getElementById("returnFormErrors");
  const returnHistoryBody = document.getElementById("returnHistoryTableBody");

  function renderActiveIssues() {
    const issues = StorageService.getIssues().filter((i) => Number(i.remainingQty) > 0);
    const q = activeIssueSearch.value.trim().toLowerCase();

    // Populate dropdown with all active issues
    const currentSelection = returnIssueSelect.value;
    returnIssueSelect.innerHTML =
      `<option value="">-- Select an active issue record --</option>` +
      issues
        .map(
          (i) =>
            `<option value="${esc(i.issueId)}">${esc(i.issueId)} • ${esc(i.studentName)} • ${esc(i.toolName)} (Rem: ${i.remainingQty})</option>`
        )
        .join("");

    if (issues.some((i) => i.issueId === currentSelection)) {
      returnIssueSelect.value = currentSelection;
    }

    const filtered = issues.filter((i) => {
      return (
        !q ||
        i.issueId.toLowerCase().includes(q) ||
        i.studentName.toLowerCase().includes(q) ||
        i.studentId.toLowerCase().includes(q) ||
        i.toolName.toLowerCase().includes(q)
      );
    });

    if (filtered.length === 0) {
      activeIssuesBody.innerHTML = `
        <tr>
          <td colspan="6" class="text-center text-muted py-4 small">
            <i class="bi bi-check-circle text-success me-1"></i>No active unreturned tools found.
          </td>
        </tr>`;
      return;
    }

    activeIssuesBody.innerHTML = filtered
      .map((i) => {
        const overdue = App.isOverdue(i.expectedReturnDate, i.remainingQty);
        return `
        <tr class="${overdue ? "table-danger bg-opacity-25" : ""}">
          <td class="fw-semibold">${esc(i.issueId)}</td>
          <td>
            <div class="fw-semibold">${esc(i.studentName)}</div>
            <small class="text-muted">${esc(i.studentId)}</small>
          </td>
          <td>${esc(i.toolName)}</td>
          <td>
            <span class="badge badge-soft-primary">Rem: ${i.remainingQty}</span>
            <small class="text-muted d-block">Issued: ${i.quantity}</small>
          </td>
          <td class="small">
            <div>Out: ${esc(App.formatDate(i.issueDate))}</div>
            <div class="${overdue ? "text-danger fw-bold" : "text-muted"}">
              Due: ${esc(App.formatDate(i.expectedReturnDate))}
              ${overdue ? `(${App.daysOverdue(i.expectedReturnDate)}d late)` : ""}
            </div>
          </td>
          <td class="text-end">
            <button type="button" class="btn btn-sm btn-navy select-issue-btn" data-id="${esc(i.issueId)}">
              Return
            </button>
          </td>
        </tr>`;
      })
      .join("");
  }

  function onIssueSelected(issueId) {
    returnIssueSelect.value = issueId || "";
    const issue = StorageService.getIssues().find((i) => i.issueId === issueId && i.remainingQty > 0);

    if (!issue) {
      selectedIssueBadge.textContent = "None Selected";
      selectedIssueSummary.innerHTML =
        "Select a record from the table or dropdown to view student and remaining quantity details.";
      returnQtyInput.value = 1;
      returnQtyInput.removeAttribute("max");
      returnQtyHint.textContent = "Supports partial returns.";
      return;
    }

    selectedIssueBadge.textContent = issue.issueId;
    selectedIssueSummary.innerHTML = `
      <div class="d-flex justify-content-between">
        <strong>${esc(issue.studentName)} (${esc(issue.studentId)})</strong>
        <span class="badge badge-soft-primary">Remaining: ${issue.remainingQty} of ${issue.quantity}</span>
      </div>
      <div class="text-muted mt-1">Tool: <strong>${esc(issue.toolName)}</strong> (${esc(issue.toolId)}) • Issued: ${esc(
      App.formatDate(issue.issueDate)
    )}</div>
    `;
    returnQtyInput.value = issue.remainingQty;
    returnQtyInput.max = issue.remainingQty;
    returnQtyHint.textContent = `Enter 1 to ${issue.remainingQty} (partial return keeps remaining balance open).`;
  }

  function renderReturnHistory() {
    const returns = StorageService.getReturns();
    document.getElementById("returnCountBadge").textContent = `${returns.length} Return(s)`;

    if (returns.length === 0) {
      returnHistoryBody.innerHTML = `<tr><td colspan="8" class="text-center text-muted py-4 small">No return records logged yet.</td></tr>`;
      return;
    }

    returnHistoryBody.innerHTML = [...returns]
      .reverse()
      .map((r) => {
        const condBadge =
          r.condition === "GOOD"
            ? "badge-soft-success"
            : r.condition === "DAMAGED"
            ? "badge-soft-warning"
            : "badge-soft-danger";
        return `
        <tr>
          <td class="fw-semibold">${esc(r.returnId)}</td>
          <td>${esc(r.issueId)}</td>
          <td>
            <div class="fw-semibold">${esc(r.studentName)}</div>
            <small class="text-muted">${esc(r.studentId)}</small>
          </td>
          <td>${esc(r.toolName)}</td>
          <td><span class="badge badge-soft-primary">${r.quantity}</span></td>
          <td><span class="badge ${condBadge}">${esc(r.condition)}</span></td>
          <td>${esc(App.formatDate(r.returnDate))}</td>
          <td class="small text-muted">${esc(r.remarks || "-")}</td>
        </tr>`;
      })
      .join("");
  }

  activeIssuesBody.addEventListener("click", (e) => {
    const btn = e.target.closest(".select-issue-btn");
    if (!btn) return;
    onIssueSelected(btn.dataset.id);
    returnQtyInput.focus();
  });

  returnIssueSelect.addEventListener("change", () => {
    onIssueSelected(returnIssueSelect.value);
  });

  activeIssueSearch.addEventListener("input", renderActiveIssues);

  returnForm.addEventListener("submit", (e) => {
    e.preventDefault();
    returnFormErrors.classList.add("d-none");

    const issues = StorageService.getIssues();
    const tools = StorageService.getTools();
    const returns = StorageService.getReturns();
    const incidents = StorageService.getIncidents();

    const issueId = returnIssueSelect.value;
    const issueIdx = issues.findIndex((i) => i.issueId === issueId);
    const issueRecord = issueIdx >= 0 ? issues[issueIdx] : null;
    const returnQty = parseInt(returnQtyInput.value, 10);
    const condition = returnConditionSelect.value;
    const returnDate = returnDateInput.value;
    const remarks = returnRemarksInput.value.trim();

    const result = Validator.validateReturn({
      issueRecord,
      returnQty,
      condition,
      returnDate
    });

    if (!result.valid) {
      returnFormErrors.innerHTML = result.errors.map((err) => `<div>• ${esc(err)}</div>`).join("");
      returnFormErrors.classList.remove("d-none");
      return;
    }

    const toolIdx = tools.findIndex((t) => t.id === issueRecord.toolId);
    if (toolIdx < 0) {
      App.showToast("Tool record not found in inventory.", "danger");
      return;
    }

    // 1. Update Issue Record
    issueRecord.returnedQty = Number(issueRecord.returnedQty || 0) + returnQty;
    issueRecord.remainingQty = Number(issueRecord.remainingQty) - returnQty;
    issueRecord.status = issueRecord.remainingQty === 0 ? "Returned" : "Partially Returned";

    // 2. Update Tool Inventory Quantities
    tools[toolIdx].issuedQty = Math.max(0, Number(tools[toolIdx].issuedQty) - returnQty);

    if (condition === "GOOD") {
      tools[toolIdx].availableQty += returnQty;
    } else if (condition === "DAMAGED") {
      tools[toolIdx].damagedQty += returnQty;
      incidents.push({
        incidentId: StorageService.generateIncidentId(),
        type: "DAMAGED",
        toolId: toolRecordId(tools[toolIdx]),
        toolName: tools[toolIdx].name,
        quantity: returnQty,
        studentName: issueRecord.studentName,
        studentId: issueRecord.studentId,
        issueId: issueRecord.issueId,
        dateReported: returnDate,
        description: remarks || "Returned in damaged condition during tool check-in.",
        status: "Under Repair"
      });
    } else if (condition === "MISSING") {
      tools[toolIdx].missingQty += returnQty;
      incidents.push({
        incidentId: StorageService.generateIncidentId(),
        type: "MISSING",
        toolId: toolRecordId(tools[toolIdx]),
        toolName: tools[toolIdx].name,
        quantity: returnQty,
        studentName: issueRecord.studentName,
        studentId: issueRecord.studentId,
        issueId: issueRecord.issueId,
        dateReported: returnDate,
        description: remarks || "Reported missing during tool return check-in.",
        status: "Reported Missing"
      });
    }

    // 3. Create Return Record
    const returnId = StorageService.generateReturnId();
    returns.push({
      returnId,
      issueId: issueRecord.issueId,
      studentId: issueRecord.studentId,
      studentName: issueRecord.studentName,
      toolId: issueRecord.toolId,
      toolName: issueRecord.toolName,
      quantity: returnQty,
      condition,
      returnDate,
      remarks: remarks || `Returned in ${condition} condition.`,
      receivedBy: session.name
    });

    StorageService.saveIssues(issues);
    StorageService.saveTools(tools);
    StorageService.saveReturns(returns);
    StorageService.saveIncidents(incidents);

    const logType = condition === "GOOD" ? "RETURN" : condition;
    StorageService.addLog(
      logType,
      `Returned ${returnQty}x ${issueRecord.toolName} (${condition}) from ${issueRecord.studentName} (${issueRecord.issueId}).`
    );

    App.showToast(
      `Processed return of ${returnQty}x ${issueRecord.toolName} (${condition}).` +
        (issueRecord.remainingQty > 0 ? ` ${issueRecord.remainingQty} remaining.` : "")
    );

    returnRemarksInput.value = "";
    returnConditionSelect.value = "GOOD";
    returnDateInput.value = StorageService.getRelativeDateISO(0);
    renderActiveIssues();
    onIssueSelected(issueRecord.remainingQty > 0 ? issueRecord.issueId : "");
    renderReturnHistory();
  });

  function toolRecordId(tool) {
    return tool.id;
  }

  returnDateInput.value = StorageService.getRelativeDateISO(0);
  renderActiveIssues();
  renderReturnHistory();

  // Pre-select issue if passed in URL (?issueId=ISS-1001)
  const params = new URLSearchParams(window.location.search);
  const preselectId = params.get("issueId");
  if (preselectId) {
    onIssueSelected(preselectId);
  }
})();
