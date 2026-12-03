/**
 * ============================================================================
 * issue.js - Tool Issuing Workflow & Live Issue History
 * ============================================================================
 */

(function () {
  "use strict";

  const session = App.initPage("issue");
  if (!session) return;

  const esc = App.escapeHtml;

  const issueForm = document.getElementById("issueForm");
  const issueFormErrors = document.getElementById("issueFormErrors");
  const issueIdInput = document.getElementById("issueIdInput");
  const generatedIssueIdBadge = document.getElementById("generatedIssueIdBadge");
  const issuedByInput = document.getElementById("issuedByInput");
  const studentSelect = document.getElementById("issueStudentSelect");
  const studentIdDisplay = document.getElementById("issueStudentIdDisplay");
  const studentDeptDisplay = document.getElementById("issueStudentDeptDisplay");
  const toolSelect = document.getElementById("issueToolSelect");
  const toolIdDisplay = document.getElementById("issueToolIdDisplay");
  const availDisplay = document.getElementById("issueAvailDisplay");
  const qtyInput = document.getElementById("issueQtyInput");
  const issueDateInput = document.getElementById("issueDateInput");
  const expectedReturnDateInput = document.getElementById("expectedReturnDateInput");

  const historySearch = document.getElementById("issueHistorySearch");
  const statusFilter = document.getElementById("issueStatusFilter");
  const historyBody = document.getElementById("issueHistoryTableBody");

  function refreshFormDefaults() {
    const newId = StorageService.generateIssueId();
    issueIdInput.value = newId;
    generatedIssueIdBadge.textContent = newId;
    issuedByInput.value = session.name;

    const settings = StorageService.getSettings();
    const defaultDays = Number(settings.defaultLoanDays) || 7;
    issueDateInput.value = StorageService.getRelativeDateISO(0);
    expectedReturnDateInput.value = StorageService.getRelativeDateISO(defaultDays);
  }

  function populateDropdowns() {
    const students = StorageService.getStudents();
    const tools = StorageService.getTools();

    const selectedStudent = studentSelect.value;
    studentSelect.innerHTML =
      `<option value="">-- Choose registered student --</option>` +
      students
        .map((s) => `<option value="${esc(s.id)}">${esc(s.name)} (${esc(s.id)} - ${esc(s.year)})</option>`)
        .join("");
    if (selectedStudent) studentSelect.value = selectedStudent;

    const selectedTool = toolSelect.value;
    toolSelect.innerHTML =
      `<option value="">-- Choose workshop tool --</option>` +
      tools
        .map((t) => {
          const statusLabel = t.availableQty > 0 ? `${t.availableQty} available` : "OUT OF STOCK";
          return `<option value="${esc(t.id)}">${esc(t.name)} (${esc(t.id)}) — ${statusLabel}</option>`;
        })
        .join("");
    if (selectedTool) toolSelect.value = selectedTool;
  }

  function updateStudentMeta() {
    const student = StorageService.getStudents().find((s) => s.id === studentSelect.value);
    if (student) {
      studentIdDisplay.value = student.id;
      studentDeptDisplay.value = student.department;
    } else {
      studentIdDisplay.value = "";
      studentDeptDisplay.value = "";
    }
  }

  function updateToolMeta() {
    const tool = StorageService.getTools().find((t) => t.id === toolSelect.value);
    if (tool) {
      toolIdDisplay.value = tool.id;
      availDisplay.value = tool.availableQty;
      availDisplay.className = `form-control bg-light fw-bold ${
        tool.availableQty > 0 ? "text-success" : "text-danger"
      }`;
      qtyInput.max = tool.availableQty > 0 ? tool.availableQty : 1;
    } else {
      toolIdDisplay.value = "";
      availDisplay.value = "-";
      availDisplay.className = "form-control bg-light fw-bold";
      qtyInput.removeAttribute("max");
    }
  }

  function renderIssueHistory() {
    const issues = StorageService.getIssues();
    const q = historySearch.value.trim().toLowerCase();
    const status = statusFilter.value;

    const filtered = [...issues].reverse().filter((i) => {
      const matchStatus = status === "ALL" || i.status === status;
      const matchQ =
        !q ||
        i.issueId.toLowerCase().includes(q) ||
        i.studentName.toLowerCase().includes(q) ||
        i.studentId.toLowerCase().includes(q) ||
        i.toolName.toLowerCase().includes(q);
      return matchStatus && matchQ;
    });

    if (filtered.length === 0) {
      historyBody.innerHTML = `<tr><td colspan="6" class="text-center text-muted py-4 small">No matching issue records found.</td></tr>`;
      return;
    }

    historyBody.innerHTML = filtered
      .map((i) => {
        const overdue = App.isOverdue(i.expectedReturnDate, i.remainingQty);
        const badgeClass =
          i.status === "Returned"
            ? "badge-soft-success"
            : i.status === "Partially Returned"
            ? "badge-soft-warning"
            : overdue
            ? "bg-danger text-white"
            : "badge-soft-primary";
        const statusText = overdue && i.status !== "Returned" ? "Overdue" : i.status;

        return `
        <tr>
          <td class="fw-semibold">${esc(i.issueId)}</td>
          <td>
            <div class="fw-semibold">${esc(i.studentName)}</div>
            <small class="text-muted">${esc(i.studentId)}</small>
          </td>
          <td>
            <div>${esc(i.toolName)}</div>
            <small class="text-muted">${esc(i.toolId)}</small>
          </td>
          <td>
            <span class="fw-semibold">${i.quantity}</span>
            <small class="text-muted d-block">Rem: ${i.remainingQty}</small>
          </td>
          <td class="small">
            <div>Out: ${esc(App.formatDate(i.issueDate))}</div>
            <div class="${overdue ? "text-danger fw-semibold" : "text-muted"}">Due: ${esc(App.formatDate(i.expectedReturnDate))}</div>
          </td>
          <td><span class="badge ${badgeClass}">${esc(statusText)}</span></td>
        </tr>`;
      })
      .join("");
  }

  studentSelect.addEventListener("change", updateStudentMeta);
  toolSelect.addEventListener("change", updateToolMeta);
  historySearch.addEventListener("input", renderIssueHistory);
  statusFilter.addEventListener("change", renderIssueHistory);

  issueForm.addEventListener("submit", (e) => {
    e.preventDefault();
    issueFormErrors.classList.add("d-none");

    const students = StorageService.getStudents();
    const tools = StorageService.getTools();
    const issues = StorageService.getIssues();

    const student = students.find((s) => s.id === studentSelect.value);
    const toolIndex = tools.findIndex((t) => t.id === toolSelect.value);
    const tool = toolIndex >= 0 ? tools[toolIndex] : null;
    const quantity = parseInt(qtyInput.value, 10);
    const issueDate = issueDateInput.value;
    const expectedReturnDate = expectedReturnDateInput.value;
    const issuedBy = issuedByInput.value.trim() || session.name;

    const result = Validator.validateIssue({
      student,
      tool,
      quantity,
      issueDate,
      expectedReturnDate
    });

    if (!result.valid) {
      issueFormErrors.innerHTML = result.errors.map((err) => `<div>• ${esc(err)}</div>`).join("");
      issueFormErrors.classList.remove("d-none");
      return;
    }

    const issueId = StorageService.generateIssueId();
    const newIssue = {
      issueId,
      studentId: student.id,
      studentName: student.name,
      department: student.department,
      toolId: tool.id,
      toolName: tool.name,
      quantity,
      returnedQty: 0,
      remainingQty: quantity,
      issueDate,
      expectedReturnDate,
      issuedBy,
      status: "Issued"
    };

    // Update inventory atomically
    tools[toolIndex].availableQty -= quantity;
    tools[toolIndex].issuedQty += quantity;

    issues.push(newIssue);
    StorageService.saveTools(tools);
    StorageService.saveIssues(issues);
    StorageService.addLog(
      "ISSUE",
      `Issued ${quantity}x ${tool.name} (${issueId}) to ${student.name} (${student.id}).`
    );

    App.showToast(`Issued ${quantity}x ${tool.name} to ${student.name} (${issueId}).`);

    issueForm.reset();
    refreshFormDefaults();
    populateDropdowns();
    updateStudentMeta();
    updateToolMeta();
    renderIssueHistory();
  });

  refreshFormDefaults();
  populateDropdowns();
  renderIssueHistory();
})();
