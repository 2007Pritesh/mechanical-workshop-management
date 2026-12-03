/**
 * ============================================================================
 * storage.js - LocalStorage Data Access Layer (Firebase-Ready Architecture)
 * ============================================================================
 * All reads and writes to browser LocalStorage live inside this single module.
 * Later, when migrating to Firebase Firestore, you only need to replace the
 * methods inside StorageService with Firestore queries—no UI changes needed!
 */

(function (global) {
  "use strict";

  const KEYS = {
    TOOLS: "mw_tools",
    STUDENTS: "mw_students",
    ISSUES: "mw_issues",
    RETURNS: "mw_returns",
    INCIDENTS: "mw_incidents",
    LOGS: "mw_logs",
    USERS: "mw_users",
    SESSION: "mw_session",
    SETTINGS: "mw_settings",
    INITIALIZED: "mw_initialized_v1"
  };

  /**
   * Format a Date object or offset in days into YYYY-MM-DD (local time).
   */
  function getRelativeDateISO(offsetDays) {
    const d = new Date();
    d.setDate(d.getDate() + offsetDays);
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, "0");
    const dd = String(d.getDate()).padStart(2, "0");
    return `${yyyy}-${mm}-${dd}`;
  }

  function getDefaultData() {
    const today = getRelativeDateISO(0);
    const yesterday = getRelativeDateISO(-1);
    const threeDaysAgo = getRelativeDateISO(-3);
    const sixDaysAgo = getRelativeDateISO(-6);
    const tenDaysAgo = getRelativeDateISO(-10);
    const inFourDays = getRelativeDateISO(4);
    const inSixDays = getRelativeDateISO(6);

    const tools = [
      {
        id: "TL-001",
        name: "Vernier Caliper",
        category: "Measuring Instruments",
        description: "0-150 mm stainless steel precision vernier caliper (0.02 mm least count).",
        totalQty: 20,
        availableQty: 17,
        issuedQty: 2,
        damagedQty: 1,
        missingQty: 0,
        location: "Cabinet A-1",
        condition: "Good"
      },
      {
        id: "TL-002",
        name: "Micrometer",
        category: "Measuring Instruments",
        description: "0-25 mm outside screw gauge micrometer with ratchet stop.",
        totalQty: 12,
        availableQty: 10,
        issuedQty: 2,
        damagedQty: 0,
        missingQty: 0,
        location: "Cabinet A-2",
        condition: "Good"
      },
      {
        id: "TL-003",
        name: "Steel Rule",
        category: "Measuring Instruments",
        description: "300 mm hardened stainless steel metric & imperial scale.",
        totalQty: 30,
        availableQty: 26,
        issuedQty: 3,
        damagedQty: 0,
        missingQty: 1,
        location: "Drawer A-3",
        condition: "Good"
      },
      {
        id: "TL-004",
        name: "Hammer",
        category: "Hand Tools",
        description: "500 g ball-peen workshop hammer with seasoned hickory handle.",
        totalQty: 18,
        availableQty: 17,
        issuedQty: 0,
        damagedQty: 1,
        missingQty: 0,
        location: "Rack B-1",
        condition: "Good"
      },
      {
        id: "TL-005",
        name: "Spanner Set",
        category: "Fastening Tools",
        description: "12-piece chrome-vanadium double-ended open & ring spanner set (6-32 mm).",
        totalQty: 10,
        availableQty: 9,
        issuedQty: 1,
        damagedQty: 0,
        missingQty: 0,
        location: "Rack B-2",
        condition: "Good"
      },
      {
        id: "TL-006",
        name: "Screwdriver",
        category: "Fastening Tools",
        description: "Insulated flat-head and Phillips workshop screwdriver set.",
        totalQty: 25,
        availableQty: 24,
        issuedQty: 0,
        damagedQty: 0,
        missingQty: 1,
        location: "Drawer B-3",
        condition: "Good"
      },
      {
        id: "TL-007",
        name: "Hacksaw",
        category: "Cutting Tools",
        description: "Adjustable tubular steel frame hacksaw with 300 mm HSS blade.",
        totalQty: 16,
        availableQty: 14,
        issuedQty: 2,
        damagedQty: 0,
        missingQty: 0,
        location: "Rack C-1",
        condition: "Good"
      },
      {
        id: "TL-008",
        name: "File",
        category: "Cutting Tools",
        description: "250 mm bastard flat and half-round carbon steel workshop file.",
        totalQty: 24,
        availableQty: 24,
        issuedQty: 0,
        damagedQty: 0,
        missingQty: 0,
        location: "Drawer C-2",
        condition: "Good"
      },
      {
        id: "TL-009",
        name: "Bearing Puller",
        category: "Hand Tools",
        description: "3-jaw reversible heavy-duty mechanical gear & bearing puller.",
        totalQty: 6,
        availableQty: 6,
        issuedQty: 0,
        damagedQty: 0,
        missingQty: 0,
        location: "Cabinet D-1",
        condition: "Good"
      },
      {
        id: "TL-010",
        name: "Drill Machine",
        category: "Power Tools",
        description: "13 mm portable corded electric rotary & impact hand drill (650 W).",
        totalQty: 5,
        availableQty: 4,
        issuedQty: 0,
        damagedQty: 1,
        missingQty: 0,
        location: "Power Tool Bay E-1",
        condition: "Fair"
      },
      {
        id: "TL-011",
        name: "Bench Vice",
        category: "Holding & Clamping",
        description: "125 mm cast-iron swivel-base fitting shop bench vice.",
        totalQty: 14,
        availableQty: 14,
        issuedQty: 0,
        damagedQty: 0,
        missingQty: 0,
        location: "Fitting Bench Row 1-2",
        condition: "Good"
      },
      {
        id: "TL-012",
        name: "Try Square",
        category: "Measuring Instruments",
        description: "150 mm hardened blade engineer's try square for 90-degree checks.",
        totalQty: 20,
        availableQty: 20,
        issuedQty: 0,
        damagedQty: 0,
        missingQty: 0,
        location: "Cabinet A-4",
        condition: "Good"
      },
      {
        id: "TL-013",
        name: "Outside Caliper",
        category: "Measuring Instruments",
        description: "150 mm spring-joint outside transfer caliper for cylindrical jobs.",
        totalQty: 15,
        availableQty: 15,
        issuedQty: 0,
        damagedQty: 0,
        missingQty: 0,
        location: "Drawer A-5",
        condition: "Good"
      },
      {
        id: "TL-014",
        name: "Allen Key Set",
        category: "Fastening Tools",
        description: "9-piece metric hex Allen key set (1.5 mm to 10 mm) with holder.",
        totalQty: 12,
        availableQty: 12,
        issuedQty: 0,
        damagedQty: 0,
        missingQty: 0,
        location: "Drawer B-4",
        condition: "Good"
      },
      {
        id: "TL-015",
        name: "Measuring Tape",
        category: "Measuring Instruments",
        description: "5 m retractable steel measuring tape with belt lock.",
        totalQty: 15,
        availableQty: 15,
        issuedQty: 0,
        damagedQty: 0,
        missingQty: 0,
        location: "Drawer A-6",
        condition: "Good"
      }
    ];

    const students = [
      {
        id: "ME2026001",
        name: "Aarav Kulkarni",
        department: "Mechanical Engineering",
        year: "First Year (FE)",
        division: "A",
        mobile: "9876543210"
      },
      {
        id: "ME2026002",
        name: "Priya Deshmukh",
        department: "Mechanical Engineering",
        year: "First Year (FE)",
        division: "A",
        mobile: "9823456781"
      },
      {
        id: "ME2026003",
        name: "Rohan Jadhav",
        department: "Mechanical Engineering",
        year: "First Year (FE)",
        division: "B",
        mobile: "9765432109"
      },
      {
        id: "ME2026004",
        name: "Sneha Joshi",
        department: "Mechanical Engineering",
        year: "Second Year (SE)",
        division: "A",
        mobile: "9890123456"
      },
      {
        id: "ME2026005",
        name: "Aditya Nair",
        department: "Production Engineering",
        year: "First Year (FE)",
        division: "B",
        mobile: "9812345670"
      },
      {
        id: "ME2026006",
        name: "Kavita Verma",
        department: "Mechanical Engineering",
        year: "Second Year (SE)",
        division: "B",
        mobile: "9845012345"
      },
      {
        id: "ME2026007",
        name: "Omkar Shinde",
        department: "Automobile Engineering",
        year: "First Year (FE)",
        division: "A",
        mobile: "9730112233"
      },
      {
        id: "ME2026008",
        name: "Tanvi More",
        department: "Mechanical Engineering",
        year: "Third Year (TE)",
        division: "A",
        mobile: "9922334455"
      }
    ];

    const issues = [
      {
        issueId: "ISS-1001",
        studentId: "ME2026001",
        studentName: "Aarav Kulkarni",
        department: "Mechanical Engineering",
        toolId: "TL-001",
        toolName: "Vernier Caliper",
        quantity: 2,
        returnedQty: 0,
        remainingQty: 2,
        issueDate: tenDaysAgo,
        expectedReturnDate: threeDaysAgo,
        issuedBy: "Prof. Rajesh Sharma",
        status: "Issued"
      },
      {
        issueId: "ISS-1002",
        studentId: "ME2026002",
        studentName: "Priya Deshmukh",
        department: "Mechanical Engineering",
        toolId: "TL-002",
        toolName: "Micrometer",
        quantity: 2,
        returnedQty: 0,
        remainingQty: 2,
        issueDate: yesterday,
        expectedReturnDate: inSixDays,
        issuedBy: "Mr. Suresh Patil",
        status: "Issued"
      },
      {
        issueId: "ISS-1003",
        studentId: "ME2026003",
        studentName: "Rohan Jadhav",
        department: "Mechanical Engineering",
        toolId: "TL-003",
        toolName: "Steel Rule",
        quantity: 5,
        returnedQty: 2,
        remainingQty: 3,
        issueDate: sixDaysAgo,
        expectedReturnDate: yesterday,
        issuedBy: "Mr. Suresh Patil",
        status: "Partially Returned"
      },
      {
        issueId: "ISS-1004",
        studentId: "ME2026004",
        studentName: "Sneha Joshi",
        department: "Mechanical Engineering",
        toolId: "TL-005",
        toolName: "Spanner Set",
        quantity: 1,
        returnedQty: 0,
        remainingQty: 1,
        issueDate: today,
        expectedReturnDate: inFourDays,
        issuedBy: "Prof. Rajesh Sharma",
        status: "Issued"
      },
      {
        issueId: "ISS-1005",
        studentId: "ME2026001",
        studentName: "Aarav Kulkarni",
        department: "Mechanical Engineering",
        toolId: "TL-007",
        toolName: "Hacksaw",
        quantity: 2,
        returnedQty: 0,
        remainingQty: 2,
        issueDate: today,
        expectedReturnDate: inSixDays,
        issuedBy: "Mr. Suresh Patil",
        status: "Issued"
      },
      {
        issueId: "ISS-1006",
        studentId: "ME2026005",
        studentName: "Aditya Nair",
        department: "Production Engineering",
        toolId: "TL-008",
        toolName: "File",
        quantity: 2,
        returnedQty: 2,
        remainingQty: 0,
        issueDate: sixDaysAgo,
        expectedReturnDate: threeDaysAgo,
        issuedBy: "Mr. Suresh Patil",
        status: "Returned"
      }
    ];

    const returns = [
      {
        returnId: "RET-1001",
        issueId: "ISS-1006",
        studentId: "ME2026005",
        studentName: "Aditya Nair",
        toolId: "TL-008",
        toolName: "File",
        quantity: 2,
        condition: "GOOD",
        returnDate: threeDaysAgo,
        remarks: "Cleaned and returned on time.",
        receivedBy: "Mr. Suresh Patil"
      },
      {
        returnId: "RET-1002",
        issueId: "ISS-1003",
        studentId: "ME2026003",
        studentName: "Rohan Jadhav",
        toolId: "TL-003",
        toolName: "Steel Rule",
        quantity: 2,
        condition: "GOOD",
        returnDate: yesterday,
        remarks: "Partial return of 2 rules; 3 remaining with batch.",
        receivedBy: "Mr. Suresh Patil"
      }
    ];

    const incidents = [
      {
        incidentId: "INC-1001",
        type: "DAMAGED",
        toolId: "TL-001",
        toolName: "Vernier Caliper",
        quantity: 1,
        studentName: "Rohan Jadhav",
        studentId: "ME2026003",
        issueId: "ISS-0994",
        dateReported: sixDaysAgo,
        description: "Fine adjustment thumb wheel bent during fitting practical.",
        status: "Under Repair"
      },
      {
        incidentId: "INC-1002",
        type: "MISSING",
        toolId: "TL-003",
        toolName: "Steel Rule",
        quantity: 1,
        studentName: "Workshop Audit",
        studentId: "",
        issueId: "-",
        dateReported: threeDaysAgo,
        description: "Missing from Bench No. 4 after FE Division B session.",
        status: "Reported Missing"
      },
      {
        incidentId: "INC-1003",
        type: "DAMAGED",
        toolId: "TL-004",
        toolName: "Hammer",
        quantity: 1,
        studentName: "Workshop Inspection",
        studentId: "",
        issueId: "-",
        dateReported: threeDaysAgo,
        description: "Wooden handle cracked near neck; requires handle replacement.",
        status: "Under Repair"
      },
      {
        incidentId: "INC-1004",
        type: "MISSING",
        toolId: "TL-006",
        toolName: "Screwdriver",
        quantity: 1,
        studentName: "Omkar Shinde",
        studentId: "ME2026007",
        issueId: "ISS-0998",
        dateReported: yesterday,
        description: "Flat-head medium screwdriver not returned after lathe demo.",
        status: "Under Investigation"
      },
      {
        incidentId: "INC-1005",
        type: "DAMAGED",
        toolId: "TL-010",
        toolName: "Drill Machine",
        quantity: 1,
        studentName: "Workshop Inspection",
        studentId: "",
        issueId: "-",
        dateReported: yesterday,
        description: "Chuck key teeth worn and power cord strain relief loose.",
        status: "Under Repair"
      }
    ];

    const logs = [
      {
        id: "LOG-1001",
        type: "ISSUE",
        message: "Issued 2x Hacksaw (ISS-1005) to Aarav Kulkarni (ME2026001).",
        timestamp: `${today} 10:15`
      },
      {
        id: "LOG-1002",
        type: "ISSUE",
        message: "Issued 1x Spanner Set (ISS-1004) to Sneha Joshi (ME2026004).",
        timestamp: `${today} 09:40`
      },
      {
        id: "LOG-1003",
        type: "RETURN",
        message: "Returned 2x Steel Rule in GOOD condition (ISS-1003, partial return).",
        timestamp: `${yesterday} 16:20`
      },
      {
        id: "LOG-1004",
        type: "DAMAGED",
        message: "Marked 1x Drill Machine as Damaged during Workshop Inspection.",
        timestamp: `${yesterday} 14:05`
      },
      {
        id: "LOG-1005",
        type: "TOOL",
        message: "Workshop inventory initialized with 15 core mechanical tools.",
        timestamp: `${tenDaysAgo} 09:00`
      }
    ];

    const users = [
      {
        username: "admin",
        password: "admin123",
        name: "Prof. Rajesh Sharma",
        role: "Administrator",
        department: "Mechanical Engineering"
      },
      {
        username: "staff",
        password: "staff123",
        name: "Mr. Suresh Patil",
        role: "Workshop Staff",
        department: "Central Mechanical Workshop"
      },
      {
        username: "ME2026001",
        password: "student123",
        name: "Aarav Kulkarni",
        role: "Student",
        studentId: "ME2026001",
        department: "Mechanical Engineering"
      },
      {
        username: "ME2026002",
        password: "student123",
        name: "Priya Deshmukh",
        role: "Student",
        studentId: "ME2026002",
        department: "Mechanical Engineering"
      }
    ];

    const settings = {
      workshopName: "Central Mechanical Engineering Workshop",
      collegeName: "PICL First-Year Engineering Prototype",
      defaultLoanDays: 7,
      academicYear: "2026-27"
    };

    return { tools, students, issues, returns, incidents, logs, users, settings };
  }

  function safeRead(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      if (!raw) return fallback;
      const parsed = JSON.parse(raw);
      return parsed !== null && parsed !== undefined ? parsed : fallback;
    } catch (err) {
      console.warn(`Corrupted data detected for ${key}. Restoring default.`, err);
      return fallback;
    }
  }

  function safeWrite(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch (err) {
      console.error(`Failed saving ${key} to LocalStorage:`, err);
      return false;
    }
  }

  function initializeIfEmpty() {
    const defaults = getDefaultData();
    const alreadyInit = localStorage.getItem(KEYS.INITIALIZED);

    if (!alreadyInit) {
      safeWrite(KEYS.TOOLS, defaults.tools);
      safeWrite(KEYS.STUDENTS, defaults.students);
      safeWrite(KEYS.ISSUES, defaults.issues);
      safeWrite(KEYS.RETURNS, defaults.returns);
      safeWrite(KEYS.INCIDENTS, defaults.incidents);
      safeWrite(KEYS.LOGS, defaults.logs);
      safeWrite(KEYS.USERS, defaults.users);
      safeWrite(KEYS.SETTINGS, defaults.settings);
      localStorage.setItem(KEYS.INITIALIZED, "true");
      return;
    }

    // Repair any individually missing or corrupted collection
    if (!Array.isArray(safeRead(KEYS.TOOLS, null))) safeWrite(KEYS.TOOLS, defaults.tools);
    if (!Array.isArray(safeRead(KEYS.STUDENTS, null))) safeWrite(KEYS.STUDENTS, defaults.students);
    if (!Array.isArray(safeRead(KEYS.ISSUES, null))) safeWrite(KEYS.ISSUES, defaults.issues);
    if (!Array.isArray(safeRead(KEYS.RETURNS, null))) safeWrite(KEYS.RETURNS, defaults.returns);
    if (!Array.isArray(safeRead(KEYS.INCIDENTS, null))) safeWrite(KEYS.INCIDENTS, defaults.incidents);
    if (!Array.isArray(safeRead(KEYS.LOGS, null))) safeWrite(KEYS.LOGS, defaults.logs);
    if (!Array.isArray(safeRead(KEYS.USERS, null))) safeWrite(KEYS.USERS, defaults.users);
    if (typeof safeRead(KEYS.SETTINGS, null) !== "object" || safeRead(KEYS.SETTINGS, null) === null) {
      safeWrite(KEYS.SETTINGS, defaults.settings);
    }
  }

  const StorageService = {
    KEYS,
    getRelativeDateISO,

    init() {
      initializeIfEmpty();
    },

    resetDemoData() {
      const defaults = getDefaultData();
      safeWrite(KEYS.TOOLS, defaults.tools);
      safeWrite(KEYS.STUDENTS, defaults.students);
      safeWrite(KEYS.ISSUES, defaults.issues);
      safeWrite(KEYS.RETURNS, defaults.returns);
      safeWrite(KEYS.INCIDENTS, defaults.incidents);
      safeWrite(KEYS.LOGS, defaults.logs);
      safeWrite(KEYS.USERS, defaults.users);
      safeWrite(KEYS.SETTINGS, defaults.settings);
      localStorage.setItem(KEYS.INITIALIZED, "true");
    },

    // --- Collection Getters & Setters ---
    getTools() { return safeRead(KEYS.TOOLS, []); },
    saveTools(tools) { return safeWrite(KEYS.TOOLS, tools); },

    getStudents() { return safeRead(KEYS.STUDENTS, []); },
    saveStudents(students) { return safeWrite(KEYS.STUDENTS, students); },

    getIssues() { return safeRead(KEYS.ISSUES, []); },
    saveIssues(issues) { return safeWrite(KEYS.ISSUES, issues); },

    getReturns() { return safeRead(KEYS.RETURNS, []); },
    saveReturns(returns) { return safeWrite(KEYS.RETURNS, returns); },

    getIncidents() { return safeRead(KEYS.INCIDENTS, []); },
    saveIncidents(incidents) { return safeWrite(KEYS.INCIDENTS, incidents); },

    getLogs() { return safeRead(KEYS.LOGS, []); },
    saveLogs(logs) { return safeWrite(KEYS.LOGS, logs); },

    getUsers() { return safeRead(KEYS.USERS, []); },
    saveUsers(users) { return safeWrite(KEYS.USERS, users); },

    getSettings() { return safeRead(KEYS.SETTINGS, getDefaultData().settings); },
    saveSettings(settings) { return safeWrite(KEYS.SETTINGS, settings); },

    // --- Session Helpers ---
    getSession() {
      return safeRead(KEYS.SESSION, null);
    },
    setSession(user) {
      return safeWrite(KEYS.SESSION, user);
    },
    clearSession() {
      localStorage.removeItem(KEYS.SESSION);
    },

    // --- Activity Log Helper ---
    addLog(type, message) {
      const logs = this.getLogs();
      const now = new Date();
      const ts = `${getRelativeDateISO(0)} ${String(now.getHours()).padStart(2, "0")}:${String(
        now.getMinutes()
      ).padStart(2, "0")}`;
      const newLog = {
        id: `LOG-${Date.now().toString().slice(-6)}`,
        type,
        message,
        timestamp: ts
      };
      logs.unshift(newLog);
      this.saveLogs(logs.slice(0, 60)); // keep latest 60 logs
      return newLog;
    },

    // --- ID Generators ---
    generateIssueId() {
      const issues = this.getIssues();
      let maxNum = 1000;
      issues.forEach((item) => {
        const match = String(item.issueId || "").match(/ISS-(\d+)/);
        if (match) {
          const num = parseInt(match[1], 10);
          if (num > maxNum) maxNum = num;
        }
      });
      return `ISS-${maxNum + 1}`;
    },

    generateReturnId() {
      const returns = this.getReturns();
      let maxNum = 1000;
      returns.forEach((item) => {
        const match = String(item.returnId || "").match(/RET-(\d+)/);
        if (match) {
          const num = parseInt(match[1], 10);
          if (num > maxNum) maxNum = num;
        }
      });
      return `RET-${maxNum + 1}`;
    },

    generateIncidentId() {
      const incidents = this.getIncidents();
      let maxNum = 1000;
      incidents.forEach((item) => {
        const match = String(item.incidentId || "").match(/INC-(\d+)/);
        if (match) {
          const num = parseInt(match[1], 10);
          if (num > maxNum) maxNum = num;
        }
      });
      return `INC-${maxNum + 1}`;
    },

    generateToolId() {
      const tools = this.getTools();
      let maxNum = 0;
      tools.forEach((t) => {
        const match = String(t.id || "").match(/TL-(\d+)/);
        if (match) {
          const num = parseInt(match[1], 10);
          if (num > maxNum) maxNum = num;
        }
      });
      return `TL-${String(maxNum + 1).padStart(3, "0")}`;
    },

    // --- Export / Import All Data (for Settings backup) ---
    exportAllData() {
      return {
        exportedAt: new Date().toISOString(),
        tools: this.getTools(),
        students: this.getStudents(),
        issues: this.getIssues(),
        returns: this.getReturns(),
        incidents: this.getIncidents(),
        logs: this.getLogs(),
        settings: this.getSettings()
      };
    },

    importAllData(payload) {
      if (!payload || !Array.isArray(payload.tools) || !Array.isArray(payload.students)) {
        throw new Error("Invalid backup file structure.");
      }
      this.saveTools(payload.tools);
      this.saveStudents(payload.students);
      if (Array.isArray(payload.issues)) this.saveIssues(payload.issues);
      if (Array.isArray(payload.returns)) this.saveReturns(payload.returns);
      if (Array.isArray(payload.incidents)) this.saveIncidents(payload.incidents);
      if (Array.isArray(payload.logs)) this.saveLogs(payload.logs);
      if (payload.settings && typeof payload.settings === "object") {
        this.saveSettings(payload.settings);
      }
    }
  };

  StorageService.init();
  global.StorageService = StorageService;
})(window);
