# Task One (Backend): Job Offerings CRUD & Excel Upload

> This task is **synced** with `frontend/tasks/task-one.md`.
> Both files share the same **API Contract** (section 3) and **Excel Columns** (section 4). If anything changes, update BOTH files and tell your partner.

---

## 1. Goal

Kick off the **Job Application Tracker** backend with a simple, easy-to-understand first module:
1. Connect to MongoDB.
2. Build **CRUD** for **Job Offerings** (list, view, add, edit, delete).
3. Provide a **downloadable Excel template** (`.xlsx`).
4. Let the admin **upload that Excel file** to add multiple job offerings at once (with clear row-by-row errors if any row is invalid).

Keep it **CMS-style and simple**. Companies Master, auth, student portal, and permissions will come in later tasks.

---

## 2. Folder Structure & Files to Create

Only **5 files** need to be created for Task One:

```text
backend/
├── server.js                        (edit: connect DB + mount routes)
├── .env                             (existing — local only, NEVER commit)
├── .env.example                     (existing — commit this)
├── .gitignore                       (existing)
├── .nvmrc                           (existing — Node 22 LTS, run `nvm use`)
├── config/
│   └── db.js                        (create — Phase 1: MongoDB connection)
├── models/
│   └── JobOffering.js               (create — Phase 2: offering schema/model)
├── middlewares/
│   └── upload.js                    (create — Phase 3: Multer .xlsx upload)
├── controllers/
│   └── offeringController.js        (create — Phase 2: CRUD, Phase 3: Excel)
├── routes/
│   └── offeringRoutes.js            (create — Phase 2 + Phase 3 routes)
└── tasks/
    └── task-one.md
```

> No extra `constants/`, `utils/`, `services/`, or `validations/` folders are needed right now. Use plain `try/catch`, Mongoose validation, and `console.log`/`console.error`.

---

## 3. Shared API Contract (Synced with Frontend)

Base URL: `http://localhost:5000/api`

| Phase | Method | URL | Purpose |
|-------|--------|-----|---------|
| 1 | GET | `/api/health` | Check server & MongoDB connection |
| 3 | GET | `/api/offerings/template` | Download `.xlsx` template file |
| 3 | POST | `/api/offerings/upload` | Upload `.xlsx` (`multipart/form-data`, field: `file`) |
| 2 | GET | `/api/offerings` | List all offerings (optional `?status=Published&search=tcs`) |
| 2 | GET | `/api/offerings/:id` | Get one offering |
| 2 | POST | `/api/offerings` | Create one offering |
| 2 | PUT | `/api/offerings/:id` | Update one offering |
| 2 | DELETE | `/api/offerings/:id` | Delete one offering |

> **Important Express rule:** Put `/template` and `/upload` routes **BEFORE** `/:id` in `offeringRoutes.js`, otherwise Express thinks `"template"` is an `:id`.

### Job Offering fields

| Field | Type | Rules |
|-------|------|-------|
| `_id` | ObjectId | Auto from MongoDB |
| `companyName` | String | Required, trimmed |
| `jobTitle` | String | Required, trimmed |
| `opportunityType` | String | Enum: `Full-Time`, `Internship`, `Internship + PPO`, `Contract` (default: `Full-Time`) |
| `workMode` | String | Enum: `On-Site`, `Hybrid`, `Remote` (default: `On-Site`) |
| `location` | String | Optional, trimmed, default `""` |
| `packageOrStipend` | String | Optional, trimmed, default `""` (e.g. `7 LPA` or `25000/month`) |
| `deadline` | Date | Optional, default `null` |
| `applicationLink` | String | Optional, trimmed, default `""` |
| `status` | String | Enum: `Draft`, `Published`, `Closed` (default: `Draft`) |
| `createdAt`, `updatedAt` | Date | Auto via Mongoose `timestamps: true` |

> Only pick these allowed fields from `req.body` — never pass raw `req.body` straight into `create()`.

### Response format

Success (single):
```json
{ "success": true, "message": "Offering created successfully", "data": { ...offering } }
```

Success (list):
```json
{ "success": true, "message": "Offerings fetched successfully", "count": 4, "data": [ ... ] }
```

Success (Excel upload):
```json
{
  "success": true,
  "message": "Uploaded 3 offering(s), skipped 1 invalid row(s)",
  "data": {
    "totalRows": 4,
    "createdCount": 3,
    "skippedCount": 1,
    "errors": [
      { "row": 5, "message": "companyName and jobTitle are required" }
    ]
  }
}
```

Error:
```json
{ "success": false, "message": "Invalid offering id" }
```

### Status codes

| Case | Code |
|------|------|
| OK (GET, PUT, DELETE, upload) | 200 |
| Created (POST) | 201 |
| Validation error / bad id / wrong file | 400 |
| Offering not found | 404 |
| Unexpected error | 500 |

---

## 4. Excel Template Columns (Shared with Frontend)

File name: `Job_Offerings_Template.xlsx` (sheet name: `Offerings`)

| Column | Header | Required? | Allowed / Example |
|--------|--------|-----------|-------------------|
| A | `companyName` | Yes | `Tata Consultancy Services` |
| B | `jobTitle` | Yes | `Software Engineer` |
| C | `opportunityType` | No | `Full-Time`, `Internship`, `Internship + PPO`, `Contract` |
| D | `workMode` | No | `On-Site`, `Hybrid`, `Remote` |
| E | `location` | No | `Hyderabad` |
| F | `packageOrStipend` | No | `7 LPA` or `25000/month` |
| G | `deadline` | No | `2027-01-31` |
| H | `applicationLink` | No | `https://careers.tcs.com` |
| I | `status` | No | `Draft`, `Published`, `Closed` (default: `Draft`) |

Include **1 sample row** in the template so the admin immediately understands how to fill it in (or tell them to replace/delete it before uploading).

---

## 5. Step-by-Step Phases

### Phase 1: Environment & Database Connection

Files: **`config/db.js`** (create), **`server.js`** (edit)

1. Run `nvm use` inside `backend/` so you are on **Node 22 LTS**.
2. Check `.env` has:
   ```env
   PORT=5000
   MONGO_URI=mongodb://127.0.0.1:27017/job_tracker
   ```
3. Create `config/db.js`:
   - Export async function `connectDB()`.
   - Call `await mongoose.connect(process.env.MONGO_URI)`.
   - On success: `console.log(\`MongoDB Connected: \${conn.connection.host}\`)`.
   - On failure: `console.error('MongoDB connection failed:', error.message)` and `process.exit(1)`.
4. Edit `server.js`:
   - Keep `import 'dotenv/config';` on line 1.
   - Configure CORS with `exposedHeaders: ['Content-Disposition']` so the frontend can read the downloaded Excel filename.
   - Call `await connectDB()` before `app.listen(PORT)`.
   - Add `GET /api/health` returning `{ success: true, message: "Server is running" }`.

---

### Phase 2: Job Offerings CRUD

Files: **`models/JobOffering.js`**, **`controllers/offeringController.js`**, **`routes/offeringRoutes.js`** (create), **`server.js`** (edit)

1. **`models/JobOffering.js`**:
   - Define the schema using the fields from section 3.
   - Set collection name explicitly: `collection: 'rgukt_job_offerings'`.
   - Enable `timestamps: true`.
2. **`controllers/offeringController.js`**:
   - `getOfferings`: optional `status` filter and `search` (matches `companyName`, `jobTitle`, or `location`, case-insensitive). Sort newest first (`createdAt: -1`). Return `count` + `data`.
   - `getOfferingById`: check `mongoose.isValidObjectId(id)` (400 if invalid), 404 if not found.
   - `createOffering`: pick only allowed fields, save, return 201.
   - `updateOffering`: validate id, pick allowed fields, `findByIdAndUpdate` with `{ new: true, runValidators: true }`, 404 if not found.
   - `deleteOffering`: validate id, `findByIdAndDelete`, 404 if not found.
   - Keep one small `handleError(error, res)` helper for `ValidationError` (400) and unexpected errors (500).
3. **`routes/offeringRoutes.js`**:
   - Map `GET /`, `GET /:id`, `POST /`, `PUT /:id`, `DELETE /:id`.
4. **`server.js`**:
   - Mount `app.use('/api/offerings', offeringRoutes)`.

---

### Phase 3: Downloadable Excel Template & Bulk Upload

Files: **`middlewares/upload.js`** (create), edit **`controllers/offeringController.js`** and **`routes/offeringRoutes.js`**

1. **`middlewares/upload.js`**:
   - Use `multer({ storage: multer.memoryStorage(), limits: { fileSize: 5 * 1024 * 1024 } })`.
   - Accept only `.xlsx` files (return 400 with a clear message for anything else).
   - Export `uploadExcel = upload.single('file')`.
2. **`downloadTemplate` in `offeringController.js`**:
   - Use `exceljs` to create a workbook with sheet `Offerings`.
   - Add the 9 columns from section 4 with bold header row.
   - Add dropdown validation for `opportunityType`, `workMode`, and `status`.
   - Add 1 clear example row.
   - Set headers:
     - `Content-Type: application/vnd.openxmlformats-officedocument.spreadsheetml.sheet`
     - `Content-Disposition: attachment; filename="Job_Offerings_Template.xlsx"`
   - Send with `await workbook.xlsx.write(res)` and `res.end()`.
3. **`uploadOfferings` in `offeringController.js`**:
   - If `!req.file`, return 400 (`"Please upload an .xlsx file"`).
   - Read buffer with `exceljs`: `await workbook.xlsx.load(req.file.buffer)`.
   - Loop from **row 2** onwards (skip header row; skip completely blank rows).
   - For each row:
     - Read columns A–I matching section 4.
     - If `companyName` or `jobTitle` is empty, push `{ row, message }` to `errors` and continue.
     - Otherwise try creating the `JobOffering` document (catch validation errors per row and record in `errors` so one bad row doesn't stop good rows).
   - Return `{ totalRows, createdCount, skippedCount, errors }`.
4. **`routes/offeringRoutes.js`**:
   - Add **above `/:id`**:
     - `router.get('/template', downloadTemplate);`
     - `router.post('/upload', uploadExcel, uploadOfferings);`

---

## 6. How to Test

- [ ] Without MongoDB -> logs error and exits.
- [ ] With MongoDB -> `GET /api/health` returns 200.
- [ ] `POST /api/offerings` -> 201.
- [ ] `GET /api/offerings` -> list + `count`; `?status=Published` and `?search=...` filter correctly.
- [ ] `GET /api/offerings/abc` -> 400; random valid id -> 404.
- [ ] `PUT /api/offerings/:id` -> 200 with updated fields.
- [ ] `DELETE /api/offerings/:id` -> 200; delete again -> 404.
- [ ] `GET /api/offerings/template` -> downloads a valid `Job_Offerings_Template.xlsx` file.
- [ ] `POST /api/offerings/upload` with non-`.xlsx` file -> 400.
- [ ] `POST /api/offerings/upload` with valid rows + 1 missing-title row -> saves valid rows, reports the bad row number and reason in `errors`.
- [ ] Collection in MongoDB is named `rgukt_job_offerings`.

---

## 7. Dependencies

Already installed in `backend/package.json`: `express`, `mongoose`, `cors`, `dotenv`, `multer`, `exceljs`. **No new packages needed.**

---

## 8. Definition of Done

- All 3 phases work and all checks in section 6 pass.
- Folder structure matches section 2.
- `.env` is ignored by git; `.env.example` stays committed.
- Update `CHANGELOG.md` in simple words when done.
