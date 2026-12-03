/**
 * ============================================================================
 * reports.js - 7 Workshop Reports, Date/Search Filtering, Print & CSV Export
 * ============================================================================
 */

(function () {
  "use strict";

  const session = App.initPage("reports");
  if (!session) return;

  const esc = App.escapeHtml;

  const reportTypeSelect = document.getElementById("reportTypeSelect");
  const fromDateInput = document.getElementById("reportFromDate");
  const toDateInput = document.getElementById("reportToDate");
  const searchInput = document.getElementById("reportSearchInput");
  const summaryRow = document.getElementById("reportSummaryRow");
  const tableTitle = document.getElementById("reportTableTitle");
  const rowCountBadge = document.getElementById("reportRowCount");
  const tableHead = document.getElementById("reportTableHead");
  const tableBody = document.getElementById("reportTableBody");

  let currentReportData = { title: "", headers: [], rows: [] };

  function setDefaultDatesForType(type) {
    const today = StorageService.getRelativeDateISO(0);
    if (type === "daily-issue") {
      fromDateInput.value = today;
      toDateInput.value = today;
      fromDateInput.disabled = false;
      toDateInput.disabled = false;
    } else if (type === "monthly-issue") {
      fromDateInput.value = today.slice(0, 7) + "-01";
      toDateInput.value = today;
      fromDateInput.disabled = false;
      toDateInput.disabled = false;
    } else if (type === "complete-inventory" || type === "student-usage") {
      fromDateInput.value = "";
      toDateInput.value = "";
      fromDateInput.disabled = type === "complete-inventory";
      toDateInput.disabled = type === "complete-inventory";
    } else {
      fromDateInput.value = StorageService.getRelativeDateISO(-30);
      toDateInput.value = today;
      fromDateInput.disabled = false;
      toDateInput.disabled = false;
    }
  }

  function inDateRange(dateStr, from, to) {
    if (!dateStr) return true;
    if (from && dateStr < from) return false;
    if (to && dateStr > to) return false;
    return true;
  }

  function matchesSearch(rowCells, query) {
    if (!query) return true;
    const q = query.toLowerCase();
    return rowCells.some((cell) => String(cell).toLowerCase().includes(q));
  }

  function buildReport() {
    const type = reportTypeSelect.value;
    const from = fromDateInput.value;
    const to = toDateInput.value;
    const q = searchInput.value.trim();

    const tools = StorageService.getTools();
    const students = StorageService.getStudents();
    const issues = StorageService.getIssues();
    const returns = StorageService.getReturns();
    const incidents = StorageService.getIncidents();

    let title = "";
    let headers = [];
    let rows = [];
    let stats = [];

    if (type === "daily-issue" || type === "monthly-issue") {
      title = type === "daily-issue" ? "Daily Tool Issue Report" : "Monthly Tool Issue Report";
      headers = ["Issue ID", "Student ID", "Student Name", "Department", "Tool Name", "Qty", "Remaining", "Issue Date", "Expected Return", "Status"];
      rows = issues
        .filter((i) => inDateRange(i.issueDate, from, to))
        .map((i) => [
          i.issueId,
          i.studentId,
          i.studentName,
          i.department,
          i.toolName,
          i.quantity,
          i.remainingQty,
          i.issueDate,
          i.expectedReturnDate,
          i.status
        ])
        .filter((r) => matchesSearch(r, q));

      const totalQty = rows.reduce((s, r) => s + Number(r[5]), 0);
      const activeRem = rows.reduce((s, r) => s + Number(r[6]), 0);
      stats = [
        { label: "Issue Transactions", value: rows.length },
        { label: "Total Units Issued", value: totalQty },
        { label: "Pending Return Units", value: activeRem }
      ];
    } else if (type === "tool-return") {
      title = "Tool Return Report";
      headers = ["Return ID", "Issue ID", "Student ID", "Student Name", "Tool Name", "Returned Qty", "Condition", "Return Date", "Remarks"];
      rows = returns
        .filter((r) => inDateRange(r.returnDate, from, to))
        .map((r) => [
          r.returnId,
          r.issueId,
          r.studentId,
          r.studentName,
          r.toolName,
          r.quantity,
          r.condition,
          r.returnDate,
          r.remarks || "-"
        ])
        .filter((r) => matchesSearch(r, q));

      const totalRet = rows.reduce((s, r) => s + Number(r[5]), 0);
      const goodRet = rows.filter((r) => r[6] === "GOOD").reduce((s, r) => s + Number(r[5]), 0);
      stats = [
        { label: "Return Entries", value: rows.length },
        { label: "Total Units Returned", value: totalRet },
        { label: "Good Condition Units", value: goodRet }
      ];
    } else if (type === "damaged-tool" || type === "missing-tool") {
      const target = type === "damaged-tool" ? "DAMAGED" : "MISSING";
      title = target === "DAMAGED" ? "Damaged Tool Report" : "Missing Tool Report";
      headers = ["Incident ID", "Tool ID", "Tool Name", "Qty", "Student / Source", "Issue ID", "Date Reported", "Description", "Current Status"];
      rows = incidents
        .filter((inc) => inc.type === target && inDateRange(inc.dateReported, from, to))
        .map((inc) => [
          inc.incidentId,
          inc.toolId,
          inc.toolName,
          inc.quantity,
          inc.studentName || "Workshop Inspection",
          inc.issueId || "-",
          inc.dateReported,
          inc.description,
          inc.status
        ])
        .filter((r) => matchesSearch(r, q));

      const qtySum = rows.reduce((s, r) => s + Number(r[3]), 0);
      stats = [
        { label: "Incident Records", value: rows.length },
        { label: "Total Units Affected", value: qtySum }
      ];
    } else if (type === "student-usage") {
      title = "Student-Wise Tool Usage Report";
      headers = ["Student ID", "Full Name", "Department", "Year & Div", "Total Issues", "Total Qty Borrowed", "Currently Unreturned", "Returned Qty"];
      rows = students
        .map((s) => {
          const stIssues = issues.filter(
            (i) => i.studentId === s.id && inDateRange(i.issueDate, from, to)
          );
          const totalBorrowed = stIssues.reduce((sum, i) => sum + Number(i.quantity), 0);
          const unreturned = stIssues.reduce((sum, i) => sum + Number(i.remainingQty), 0);
          const returned = stIssues.reduce((sum, i) => sum + Number(i.returnedQty || 0), 0);
          return [
            s.id,
            s.name,
            s.department,
            `${s.year} (${s.division})`,
            stIssues.length,
            totalBorrowed,
            unreturned,
            returned
          ];
        })
        .filter((r) => matchesSearch(r, q));

      const activeBorrowers = rows.filter((r) => r[6] > 0).length;
      stats = [
        { label: "Students Listed", value: rows.length },
        { label: "Students With Active Tools", value: activeBorrowers }
      ];
    } else {
      title = "Complete Inventory Report";
      headers = ["Tool ID", "Tool Name", "Category", "Total Qty", "Available", "Issued", "Damaged", "Missing", "Location", "Condition"];
      rows = tools
        .map((t) => [
          t.id,
          t.name,
          t.category,
          t.totalQty,
          t.availableQty,
          t.issuedQty,
          t.damagedQty,
          t.missingQty,
          t.location,
          t.condition
        ])
        .filter((r) => matchesSearch(r, q));

      const tot = rows.reduce((s, r) => s + Number(r[3]), 0);
      const avail = rows.reduce((s, r) => s + Number(r[4]), 0);
      const iss = rows.reduce((s, r) => s + Number(r[5]), 0);
      stats = [
        { label: "Tool Types", value: rows.length },
        { label: "Total Units", value: tot },
        { label: "Available Units", value: avail },
        { label: "Issued Units", value: iss }
      ];
    }

    currentReportData = { title, headers, rows };
    renderReportUI(stats);
  }

  function renderReportUI(stats) {
    const { title, headers, rows } = currentReportData;
    tableTitle.textContent = title;
    rowCountBadge.textContent = `${rows.length} Row(s)`;

    const settings = StorageService.getSettings();
    document.getElementById("printWorkshopTitle").textContent = settings.workshopName || "Mechanical Workshop";
    document.getElementById("printReportMeta").textContent = `${title} • Generated on ${App.formatDate(
      App.getTodayISO()
    )} by ${session.name}`;

    summaryRow.innerHTML = stats
      .map(
        (st) => `
      <div class="col-6 col-md-3">
        <div class="card-panel p-3">
          <div class="small text-muted fw-semibold">${esc(st.label)}</div>
          <div class="h4 fw-bold text-navy mb-0">${esc(st.value)}</div>
        </div>
      </div>`
      )
      .join("");

    tableHead.innerHTML = `<tr>${headers.map((h) => `<th>${esc(h)}</th>`).join("")}</tr>`;

    if (rows.length === 0) {
      tableBody.innerHTML = `
        <tr>
          <td colspan="${headers.length}" class="text-center text-muted py-4 small">
            No records found for the selected report &amp; filters.
          </td>
        </tr>`;
      return;
    }

    tableBody.innerHTML = rows
      .map((row) => `<tr>${row.map((cell) => `<td>${esc(cell)}</td>`).join("")}</tr>`)
      .join("");
  }

  function exportCsv() {
    const { title, headers, rows } = currentReportData;
    if (rows.length === 0) {
      App.showToast("No rows available to export.", "warning");
      return;
    }

    const csvEscape = (val) => {
      const s = String(val ?? "");
      if (/[",\n\r]/.test(s)) {
        return `"${s.replace(/"/g, '""')}"`;
      }
      return s;
    };

    const lines = [headers.map(csvEscape).join(","), ...rows.map((r) => r.map(csvEscape).join(","))];
    const blob = new Blob([lines.join("\r\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);

    const a = document.createElement("a");
    const slug = title.toLowerCase().replace(/[^a-z0-9]+/g, "-");
    a.href = url;
    a.download = `${slug}-${App.getTodayISO()}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);

    App.showToast(`Exported "${title}" as CSV.`);
  }

  reportTypeSelect.addEventListener("change", () => {
    setDefaultDatesForType(reportTypeSelect.value);
    buildReport();
  });
  fromDateInput.addEventListener("change", buildReport);
  toDateInput.addEventListener("change", buildReport);
  searchInput.addEventListener("input", buildReport);

  document.getElementById("resetReportFiltersBtn").addEventListener("click", () => {
    searchInput.value = "";
    setDefaultDatesForType(reportTypeSelect.value);
    buildReport();
  });

  document.getElementById("printReportBtn").addEventListener("click", () => window.print());
  document.getElementById("exportCsvBtn").addEventListener("click", exportCsv);

  setDefaultDatesForType(reportTypeSelect.value);
  buildReport();
})();
