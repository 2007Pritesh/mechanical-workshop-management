/**
 * ============================================================================
 * students.js - Student Directory CRUD, Search & Issue/Return History
 * ============================================================================
 */

(function () {
  "use strict";

  const session = App.initPage("students");
  if (!session) return;

  const esc = App.escapeHtml;
  const searchInput = document.getElementById("studentSearchInput");
  const deptFilter = document.getElementById("studentDeptFilter");
  const yearFilter = document.getElementById("studentYearFilter");
  const tableBody = document.getElementById("studentsTableBody");

  const studentFormModal = new bootstrap.Modal(document.getElementById("studentFormModal"));
  const studentDetailsModal = new bootstrap.Modal(document.getElementById("studentDetailsModal"));

  const studentForm = document.getElementById("studentForm");
  const studentFormErrors = document.getElementById("studentFormErrors");
  const editOriginalStudentId = document.getElementById("editOriginalStudentId");
  const studentIdInput = document.getElementById("studentIdInput");
  const studentNameInput = document.getElementById("studentNameInput");
  const studentDeptInput = document.getElementById("studentDeptInput");
  const studentYearInput = document.getElementById("studentYearInput");
  const studentDivisionInput = document.getElementById("studentDivisionInput");
  const studentMobileInput = document.getElementById("studentMobileInput");

  function populateDeptFilter(students) {
    const current = deptFilter.value || "ALL";
    const depts = [...new Set(students.map((s) => s.department))].sort();
    deptFilter.innerHTML =
      `<option value="ALL">All Departments</option>` +
      depts.map((d) => `<option value="${esc(d)}">${esc(d)}</option>`).join("");
    if (depts.includes(current)) deptFilter.value = current;
  }

  function renderTable() {
    const students = StorageService.getStudents();
    const issues = StorageService.getIssues();
    populateDeptFilter(students);

    const q = searchInput.value.trim().toLowerCase();
    const dept = deptFilter.value;
    const yr = yearFilter.value;

    const filtered = students.filter((s) => {
      const matchDept = dept === "ALL" || s.department === dept;
      const matchYr = yr === "ALL" || s.year === yr;
      const matchQ =
        !q ||
        s.id.toLowerCase().includes(q) ||
        s.name.toLowerCase().includes(q) ||
        s.mobile.includes(q);
      return matchDept && matchYr && matchQ;
    });

    document.getElementById("studentCountBadge").textContent = `${filtered.length} Student(s)`;

    if (filtered.length === 0) {
      tableBody.innerHTML = `<tr><td colspan="8" class="text-center text-muted py-4">No matching student records found.</td></tr>`;
      return;
    }

    tableBody.innerHTML = filtered
      .map((s) => {
        const activeQty = issues
          .filter((i) => i.studentId === s.id && i.remainingQty > 0)
          .reduce((sum, i) => sum + Number(i.remainingQty), 0);

        return `
        <tr>
          <td class="fw-semibold">${esc(s.id)}</td>
          <td class="fw-semibold text-dark">${esc(s.name)}</td>
          <td>${esc(s.department)}</td>
          <td>${esc(s.year)}</td>
          <td><span class="badge badge-soft-secondary">Div ${esc(s.division)}</span></td>
          <td>${esc(s.mobile)}</td>
          <td>
            ${
              activeQty > 0
                ? `<span class="badge badge-soft-primary">${activeQty} tool(s)</span>`
                : `<span class="text-muted small">None</span>`
            }
          </td>
          <td class="text-end text-nowrap">
            <button type="button" class="btn btn-sm btn-outline-primary me-1" data-action="view" data-id="${esc(s.id)}" title="View Details & History">
              <i class="bi bi-eye"></i>
            </button>
            <button type="button" class="btn btn-sm btn-outline-secondary me-1" data-action="edit" data-id="${esc(s.id)}" title="Edit Student">
              <i class="bi bi-pencil"></i>
            </button>
            <button type="button" class="btn btn-sm btn-outline-danger" data-action="delete" data-id="${esc(s.id)}" title="Delete Student">
              <i class="bi bi-trash"></i>
            </button>
          </td>
        </tr>`;
      })
      .join("");
  }

  function openAddModal() {
    studentForm.reset();
    studentFormErrors.classList.add("d-none");
    editOriginalStudentId.value = "";
    document.getElementById("studentModalTitle").textContent = "Register New Student";
    studentIdInput.readOnly = false;
    studentFormModal.show();
  }

  function openEditModal(studentId) {
    const student = StorageService.getStudents().find((s) => s.id === studentId);
    if (!student) return;

    studentFormErrors.classList.add("d-none");
    editOriginalStudentId.value = student.id;
    document.getElementById("studentModalTitle").textContent = `Edit Student (${student.id})`;
    studentIdInput.value = student.id;
    studentIdInput.readOnly = true;
    studentNameInput.value = student.name;
    studentDeptInput.value = student.department;
    studentYearInput.value = student.year;
    studentDivisionInput.value = student.division;
    studentMobileInput.value = student.mobile;
    studentFormModal.show();
  }

  function openDetailsModal(studentId) {
    const student = StorageService.getStudents().find((s) => s.id === studentId);
    if (!student) return;

    const studentIssues = StorageService.getIssues().filter((i) => i.studentId === student.id);
    const activeIssues = studentIssues.filter((i) => i.remainingQty > 0);
    const studentReturns = StorageService.getReturns().filter((r) => r.studentId === student.id);

    document.getElementById("studentDetailsTitle").textContent = `${student.name} (${student.id})`;
    document.getElementById("studentDetailsBody").innerHTML = `
      <div class="row g-2 mb-3 p-3 bg-light rounded border">
        <div class="col-sm-4"><small class="text-muted d-block">Department</small><strong>${esc(student.department)}</strong></div>
        <div class="col-sm-4"><small class="text-muted d-block">Academic Year &amp; Div</small><strong>${esc(student.year)} • Div ${esc(student.division)}</strong></div>
        <div class="col-sm-4"><small class="text-muted d-block">Mobile Number</small><strong>${esc(student.mobile)}</strong></div>
      </div>

      <h6 class="fw-bold small text-uppercase text-primary mb-2">Currently Issued Tools (${activeIssues.length})</h6>
      ${
        activeIssues.length === 0
          ? `<p class="small text-muted mb-3">No active unreturned tools.</p>`
          : `<div class="table-responsive mb-3">
              <table class="table table-sm table-bordered small mb-0">
                <thead class="table-light"><tr><th>Issue ID</th><th>Tool</th><th>Remaining</th><th>Issued On</th><th>Expected Return</th></tr></thead>
                <tbody>
                  ${activeIssues
                    .map(
                      (i) => `
                    <tr>
                      <td>${esc(i.issueId)}</td>
                      <td>${esc(i.toolName)}</td>
                      <td>${i.remainingQty} of ${i.quantity}</td>
                      <td>${esc(App.formatDate(i.issueDate))}</td>
                      <td class="${App.isOverdue(i.expectedReturnDate, i.remainingQty) ? "text-danger fw-bold" : ""}">
                        ${esc(App.formatDate(i.expectedReturnDate))}
                      </td>
                    </tr>`
                    )
                    .join("")}
                </tbody>
              </table>
            </div>`
      }

      <h6 class="fw-bold small text-uppercase text-secondary mb-2">Previous Issue &amp; Return History (${studentIssues.length} issues / ${studentReturns.length} returns)</h6>
      ${
        studentIssues.length === 0
          ? `<p class="small text-muted mb-0">No previous issue history for this student.</p>`
          : `<div class="table-responsive">
              <table class="table table-sm table-striped small mb-0">
                <thead><tr><th>Issue ID</th><th>Tool</th><th>Qty</th><th>Issue Date</th><th>Status</th></tr></thead>
                <tbody>
                  ${[...studentIssues]
                    .reverse()
                    .map(
                      (i) => `
                    <tr>
                      <td>${esc(i.issueId)}</td>
                      <td>${esc(i.toolName)}</td>
                      <td>${i.quantity}</td>
                      <td>${esc(App.formatDate(i.issueDate))}</td>
                      <td><span class="badge ${i.status === "Returned" ? "badge-soft-success" : "badge-soft-primary"}">${esc(i.status)}</span></td>
                    </tr>`
                    )
                    .join("")}
                </tbody>
              </table>
            </div>`
      }
    `;
    studentDetailsModal.show();
  }

  function deleteStudent(studentId) {
    const students = StorageService.getStudents();
    const student = students.find((s) => s.id === studentId);
    if (!student) return;

    const hasActiveIssues = StorageService.getIssues().some(
      (i) => i.studentId === studentId && Number(i.remainingQty) > 0
    );

    if (hasActiveIssues) {
      App.showToast(`Cannot delete ${student.name}: student still has unreturned tools.`, "danger");
      return;
    }

    if (!window.confirm(`Delete student "${student.name}" (${student.id}) from the database?`)) {
      return;
    }

    StorageService.saveStudents(students.filter((s) => s.id !== studentId));
    StorageService.addLog("STUDENT", `Removed student ${student.name} (${student.id}).`);
    App.showToast(`Student "${student.name}" deleted.`);
    renderTable();
  }

  studentForm.addEventListener("submit", (e) => {
    e.preventDefault();
    studentFormErrors.classList.add("d-none");

    const origId = editOriginalStudentId.value;
    const isEdit = Boolean(origId);
    const students = StorageService.getStudents();

    const candidate = {
      id: studentIdInput.value.trim().toUpperCase(),
      name: studentNameInput.value.trim(),
      department: studentDeptInput.value,
      year: studentYearInput.value,
      division: studentDivisionInput.value,
      mobile: studentMobileInput.value.trim()
    };

    const result = Validator.validateStudent(candidate, students, isEdit, origId);
    if (!result.valid) {
      studentFormErrors.innerHTML = result.errors.map((err) => `<div>• ${esc(err)}</div>`).join("");
      studentFormErrors.classList.remove("d-none");
      return;
    }

    if (isEdit) {
      const idx = students.findIndex((s) => s.id === origId);
      students[idx] = candidate;
      StorageService.saveStudents(students);
      StorageService.addLog("STUDENT", `Updated student profile for ${candidate.name} (${candidate.id}).`);
      App.showToast(`Student "${candidate.name}" updated.`);
    } else {
      students.push(candidate);
      StorageService.saveStudents(students);

      // Add a demo student login account automatically so new students can sign in
      const users = StorageService.getUsers();
      if (!users.some((u) => u.username.toUpperCase() === candidate.id)) {
        users.push({
          username: candidate.id,
          password: "student123",
          name: candidate.name,
          role: "Student",
          studentId: candidate.id,
          department: candidate.department
        });
        StorageService.saveUsers(users);
      }

      StorageService.addLog("STUDENT", `Registered new student ${candidate.name} (${candidate.id}).`);
      App.showToast(`Student "${candidate.name}" registered (demo login password: student123).`);
    }

    studentFormModal.hide();
    renderTable();
  });

  tableBody.addEventListener("click", (e) => {
    const btn = e.target.closest("button[data-action]");
    if (!btn) return;
    const action = btn.dataset.action;
    const id = btn.dataset.id;

    if (action === "view") openDetailsModal(id);
    if (action === "edit") openEditModal(id);
    if (action === "delete") deleteStudent(id);
  });

  document.getElementById("addStudentBtn").addEventListener("click", openAddModal);
  searchInput.addEventListener("input", renderTable);
  deptFilter.addEventListener("change", renderTable);
  yearFilter.addEventListener("change", renderTable);
  document.getElementById("clearStudentFiltersBtn").addEventListener("click", () => {
    searchInput.value = "";
    deptFilter.value = "ALL";
    yearFilter.value = "ALL";
    renderTable();
  });

  const params = new URLSearchParams(window.location.search);
  if (params.get("search")) {
    searchInput.value = params.get("search");
  }

  renderTable();
})();
