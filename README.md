# Mechanical Workshop Tool Management System

A responsive web-based workshop inventory, tool issuing, return tracking, and reporting prototype built for a **First-Year Mechanical Engineering PICL Project**. It replaces manual paper tool registers with a clean digital dashboard powered by HTML5, CSS3, Bootstrap 5, Chart.js, and modular ES6+ JavaScript using browser `LocalStorage`.

---

## 1. Key Features & Modules

| Module | File | Description |
| :--- | :--- | :--- |
| **Role-Based Login** | `index.html` | Demonstration portal with 3 roles: **Administrator**, **Workshop Staff**, and **Student** (with one-click demo autofill buttons). |
| **Dashboard** | `pages/dashboard.html` | Live statistics cards (Total, Available, Issued, Damaged, Missing), Chart.js Tool Availability Chart (Status Doughnut / Category Bar), Recent Activities feed, Recently Issued Tools, and Overdue Returns alert table. Students see their personal issued tools & history. |
| **Tool Inventory** | `pages/inventory.html` | Manage all 15 pre-loaded mechanical tools (plus add, edit, delete, search, category filter, sort, and detailed stock modal). Blocks deleting tools with active issues. |
| **Issue Tools** | `pages/issue-tools.html` | Auto-generated Issue IDs (`ISS-xxxx`), student/tool selection with auto-filled metadata, quantity & date validation, automatic stock deduction, and live Issue History. |
| **Return Tools** | `pages/return-tools.html` | Supports **full and partial returns** (e.g., issue 5, return 3, keep 2 active) and routes tools by return condition: `GOOD` (back to available), `DAMAGED` (Damaged register), or `MISSING` (Missing register). |
| **Student Management** | `pages/students.html` | Register, edit, delete, search, and filter students by department/year, plus view each student's active tools and past issue/return history. |
| **Damaged Tools** | `pages/damaged-tools.html` | Dedicated register for damaged tools with status tracking (`Under Repair`, `Repaired & Restored`, `Scrapped / Written Off`) and direct workshop reporting. |
| **Missing Tools** | `pages/missing-tools.html` | Dedicated register for missing tools with status tracking (`Reported Missing`, `Under Investigation`, `Found & Restored`, `Replaced`). |
| **Reports** | `pages/reports.html` | 7 workshop reports (Daily Issue, Monthly Issue, Tool Return, Damaged Tool, Missing Tool, Student-Wise Usage, Complete Inventory) with date filters, search, **Print Report**, and **Export CSV**. |
| **Settings** | `pages/settings.html` | Configure workshop name & default loan days, download/restore JSON backups, view demo accounts, and reset demonstration data. |

---

## 2. Project Folder Structure

```text
mechanical-workshop-management/
├── index.html                  # Login portal
├── README.md                   # Project documentation
├── assets/
│   ├── icons/favicon.svg       # Browser tab icon
│   └── images/logo.svg         # Industrial gear logo
├── css/
│   ├── style.css               # Navy/steel-blue theme, cards, tables, print CSS
│   └── responsive.css          # Mobile drawer & responsive breakpoints
├── js/
│   ├── app.js                  # Shared sidebar, topbar, auth guard, search, notifications
│   ├── storage.js              # LocalStorage CRUD layer + first-launch sample data
│   ├── validation.js           # Form & business-rule validation helpers
│   ├── dashboard.js            # Dashboard stats, Chart.js & student portal view
│   ├── inventory.js            # Tool CRUD, search, category filter, sort, details
│   ├── issue.js                # Tool issuing form & history
│   ├── returns.js              # Active issues, partial returns & condition routing
│   ├── students.js             # Student CRUD & history modal
│   ├── incidents.js            # Shared controller for Damaged & Missing pages
│   └── reports.js              # 7 report generators, print & CSV export
└── pages/
    ├── dashboard.html
    ├── inventory.html
    ├── issue-tools.html
    ├── return-tools.html
    ├── students.html
    ├── damaged-tools.html
    ├── missing-tools.html
    ├── reports.html
    └── settings.html
```

---

## 3. Demonstration Login Accounts

> **Important Security Notice:** Authentication and data storage use browser `LocalStorage` for **academic prototype demonstration only**. This is **not secure for real production deployment**. For live deployment, replace authentication with Firebase Authentication and database calls with Firebase Firestore.

| Role | Username / ID | Password | Permissions |
| :--- | :--- | :--- | :--- |
| **Administrator** | `admin` | `admin123` | Full access to all modules, tool/student CRUD, issue/return, reports, and settings |
| **Workshop Staff** | `staff` | `staff123` | View inventory, issue tools, return tools, damaged/missing registers, and reports |
| **Student** | `ME2026001` | `student123` | View personal issued tools, due dates, history, and workshop tool availability |

*(Additional student demo login: `ME2026002` / `student123`. Any new student registered in Student Management also gets a demo login with password `student123`.)*

---

## 4. How to Run Locally

### Option A: Using Python (Recommended)
1. Open a terminal inside the `mechanical-workshop-management` folder.
2. Run:
   ```bash
   python -m http.server 8080
   ```
3. Open **Google Chrome** and visit `http://localhost:8080`.

### Option B: Using VS Code Live Server
1. Open the `mechanical-workshop-management` folder in VS Code.
2. Right-click `index.html` and select **Open with Live Server**.

---

## 5. Architecture & Future Firebase Firestore Migration

All `LocalStorage` operations are isolated inside `js/storage.js` under `StorageService` with separate collections:
- `mw_tools` -> `tools` collection
- `mw_students` -> `students` collection
- `mw_issues` -> `issues` collection
- `mw_returns` -> `returns` collection
- `mw_incidents` -> `incidents` collection
- `mw_logs` -> `logs` collection
- `mw_users` -> `users` collection / Firebase Auth
- `mw_settings` -> `settings` document

Because UI scripts (`inventory.js`, `issue.js`, `returns.js`, etc.) never call `localStorage` directly, migrating to Firebase Firestore only requires updating the methods in `js/storage.js`.
