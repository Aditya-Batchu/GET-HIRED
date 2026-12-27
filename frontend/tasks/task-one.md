# Task One (Frontend): Job Offerings CRUD & Excel Upload

> This task is **synced** with `backend/tasks/task-one.md`.
> Both files share the same **API Contract** (section 3) and **Excel Columns** (section 4). If anything changes, update BOTH files and tell your partner.

---

## 1. Goal

Kick off the **Job Application Tracker** frontend with a simple, easy-to-understand page for **Job Offerings**:
1. Connect to the backend API using Axios.
2. Build the **Job Offerings** page with summary cards, search, status filter, **AG Grid table**, and **Add / Edit / Delete** (CRUD).
3. Add a **Download Template** button (downloads the `.xlsx` file from backend).
4. Add an **Upload Excel** button + modal to upload multiple job offerings at once and show a clear result summary (uploaded count, skipped count, and row errors).

Companies Master, auth, student portal, and permissions will come in later tasks.

---

## 2. Folder Structure & Files to Create

Only **8 files** need to be created for Task One:

```text
frontend/
├── vite.config.js                      (existing — proxies /api to http://localhost:5000)
├── index.html                          (existing)
├── .env                                (existing — local only, NEVER commit)
├── .env.example                        (existing — commit this)
├── .gitignore                          (existing)
├── .nvmrc                              (existing — Node 22 LTS, run `nvm use`)
├── src/
│   ├── main.jsx                        (existing)
│   ├── App.jsx                         (edit: render OfferingsPage)
│   ├── services/
│   │   ├── api.js                      (create — Phase 1: axios instance)
│   │   └── offeringApi.js              (create — Phase 1: CRUD + download + upload)
│   ├── components/
│   │   ├── StatusBadge.jsx             (create — Phase 2: Draft/Published/Closed pill)
│   │   ├── StatCard.jsx                (create — Phase 2: summary count card)
│   │   └── ConfirmDialog.jsx           (create — Phase 2: delete confirmation dialog)
│   └── features/
│       └── offerings/
│           ├── OfferingsPage.jsx          (create — Phase 2 + Phase 3)
│           ├── OfferingFormModal.jsx      (create — Phase 2: add/edit modal)
│           └── UploadOfferingsModal.jsx   (create — Phase 3: Excel upload modal)
└── tasks/
    └── task-one.md
```

---

## 3. Shared API Contract (Synced with Backend)

Base URL (from `.env`): `VITE_API_BASE_URL=/api` (Vite proxies `/api` -> `http://localhost:5000`).

| Phase | Method | URL | Purpose |
|-------|--------|-----|---------|
| 1 | GET | `/api/health` | Check backend connection |
| 3 | GET | `/api/offerings/template` | Download `.xlsx` template (`responseType: 'blob'`) |
| 3 | POST | `/api/offerings/upload` | Upload `.xlsx` (`FormData`, field name: `file`) |
| 2 | GET | `/api/offerings` | List all offerings (optional `?status=Published&search=tcs`) |
| 2 | GET | `/api/offerings/:id` | Get one offering |
| 2 | POST | `/api/offerings` | Create one offering |
| 2 | PUT | `/api/offerings/:id` | Update one offering |
| 2 | DELETE | `/api/offerings/:id` | Delete one offering |

### Offering object

```json
{
  "_id": "665f...",
  "companyName": "Tata Consultancy Services",
  "jobTitle": "Software Engineer",
  "opportunityType": "Full-Time",
  "workMode": "Hybrid",
  "location": "Hyderabad",
  "packageOrStipend": "7 LPA",
  "deadline": "2027-01-31T00:00:00.000Z",
  "applicationLink": "https://careers.tcs.com",
  "status": "Published",
  "createdAt": "2026-12-27T10:00:00.000Z",
  "updatedAt": "2026-12-27T10:00:00.000Z"
}
```

### Status handling

| Code | What UI should do |
|------|-------------------|
| 200 / 201 | Show success message, refresh table |
| 400 | Show validation / file error clearly |
| 404 | Show not found message, refresh table |
| 500 / Network | Show friendly error message |

---

## 4. Excel Template Columns (Shared with Backend)

File: `Job_Offerings_Template.xlsx`

`companyName` (required), `jobTitle` (required), `opportunityType`, `workMode`, `location`, `packageOrStipend`, `deadline`, `applicationLink`, `status`.

---

## 5. Step-by-Step Phases

### Phase 1: Env & API Setup

Files: **`src/services/api.js`**, **`src/services/offeringApi.js`** (create)

1. Run `nvm use` inside `frontend/` (Node 22 LTS).
2. Make sure `frontend/.env` and `.env.example` have:
   ```env
   VITE_API_BASE_URL=/api
   ```
3. Create **`src/services/api.js`**:
   - Axios instance with `baseURL: import.meta.env.VITE_API_BASE_URL || '/api'`.
4. Create **`src/services/offeringApi.js`**:
   - `getOfferings(params)`
   - `getOfferingById(id)`
   - `createOffering(payload)`
   - `updateOffering(id, payload)`
   - `deleteOffering(id)`
   - `downloadTemplate()` — calls `GET /offerings/template` with `responseType: 'blob'`, reads filename from `content-disposition` (fallback `Job_Offerings_Template.xlsx`), triggers download in browser.
   - `uploadOfferingsExcel(file)` — sends `FormData` with `formData.append('file', file)` to `POST /offerings/upload`.
   - **Rule:** Components never call `axios` directly.

---

### Phase 2: Job Offerings CRUD Page

Files: **`StatusBadge.jsx`**, **`StatCard.jsx`**, **`ConfirmDialog.jsx`**, **`OfferingFormModal.jsx`**, **`OfferingsPage.jsx`** (create), **`App.jsx`** (edit)

1. **`StatusBadge.jsx`**: colored pill for `Draft` (grey/amber), `Published` (green), `Closed` (red/slate).
2. **`StatCard.jsx`**: label + count number (+ optional Lucide icon).
3. **`ConfirmDialog.jsx`**: simple "Are you sure you want to delete this offering?" modal.
4. **`OfferingFormModal.jsx`**: one modal for both **Add** and **Edit**:
   - Fields: Company Name*, Job Title*, Type (dropdown), Work Mode (dropdown), Location, Package / Stipend, Deadline (date input), Application Link, Status (dropdown).
   - Client check: `companyName` and `jobTitle` are required.
   - Disable Save while submitting (prevents double-click duplicates).
   - Pre-fill values in Edit mode; reset form when closed.
5. **`OfferingsPage.jsx`**:
   - Header: title **"Job Offerings"** and action buttons (**Download Template**, **Upload Excel**, **+ Add Offering**).
   - 4 summary cards calculated from the list: **Total**, **Published**, **Draft**, **Closed**.
   - Search box + Status filter (`All`, `Draft`, `Published`, `Closed`).
   - **AG Grid** table columns: Company, Role / Title, Type, Mode, Location, Package / Stipend, Deadline, Status (`StatusBadge`), Actions (Edit, Delete).
   - Loading state and empty state ("No job offerings yet. Add one or upload an Excel file.").
6. **`App.jsx`**: render `OfferingsPage`.

---

### Phase 3: Download Template & Upload Excel

Files: **`UploadOfferingsModal.jsx`** (create), wire buttons in **`OfferingsPage.jsx`**

1. **Download Template button** in `OfferingsPage`:
   - Calls `downloadTemplate()`.
   - Shows loading state while downloading and a friendly error if it fails.
2. **`UploadOfferingsModal.jsx`**:
   - Simple file input accepting **`.xlsx` only** (check extension before uploading).
   - **Upload** button (disabled until a file is chosen or while uploading).
   - After upload finishes, show the result clearly:
     - Total rows, Uploaded count, Skipped count.
     - If `errors.length > 0`, show a small table listing `Row #` and `Message`.
   - Include a quick link/button to **Download Template** inside the modal too.
   - After a successful upload with `createdCount > 0`, refresh the table in `OfferingsPage`.

---

## 6. How to Test

- [ ] Page loads offerings; cards show correct Total / Published / Draft / Closed counts.
- [ ] Add a new offering -> appears in table, cards update.
- [ ] Edit pre-fills fields and saves changes.
- [ ] Delete asks for confirmation; Cancel keeps row, Confirm removes it.
- [ ] Search and status filter work.
- [ ] **Download Template** saves `Job_Offerings_Template.xlsx`.
- [ ] Trying to upload a `.pdf` or `.txt` shows a clear error.
- [ ] Uploading a valid `.xlsx` adds offerings and refreshes the table.
- [ ] Uploading a sheet with 1 bad row shows uploaded count + skipped row error clearly.
- [ ] Stop backend and reload -> friendly error, no crash.
- [ ] `npm run build` passes.

---

## 7. Dependencies

Already installed: `react`, `react-dom`, `axios`, `ag-grid-community`, `ag-grid-react`, `lucide-react`. **No new packages needed.**

---

## 8. Definition of Done

- All 3 phases work and all checks in section 6 pass.
- Folder structure matches section 2.
- No hard-coded `http://localhost:5000` URLs inside `src/`.
- Update `CHANGELOG.md` in simple words when done.
