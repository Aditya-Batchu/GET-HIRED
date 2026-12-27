# PROJECT_CONTEXT.md

## 1. Document purpose and status

This document describes the standalone **Job Application Tracker** project: its purpose, requirements, user roles, architecture, modules, workflows, business rules, technology choices, and current implementation status.

It consolidates the project decisions available from previous discussions. It distinguishes between:

- **Agreed** — explicitly decided in the project discussion.
- **Proposed** — discussed as a design direction, but not frozen as a final implementation contract.
- **Not Yet Defined** — not decided or specified sufficiently to document as fact.

> **Important schema note:** The project has not yet reached a finalized database-schema stage. The previous design discussion proposed MongoDB/Mongoose collections, but did not finalize every field, data type, nullability rule, default, constraint, or index. Do not treat the proposed collection list as a frozen schema.

## 2. Project overview

The Job Application Tracker is a web application for a college Training and Placement (T&P) team. It helps the T&P team manage companies, job and internship opportunities, student records, eligibility rules, student applications, and placement-related reporting.

Students use the system to discover opportunities for which they are eligible and maintain their own application progress. Admin and authorized T&P members manage the underlying student and opportunity information and monitor activity through dashboards.

The project is a **standalone MERN application**. It is not part of RGUKT-SIS and is not part of the separate Campus Management System (CMS).

### 2.1 Main goals

1. Keep company information in one managed company master.
2. Create and manage multiple job or internship offerings for each company.
3. Maintain student academic records required for eligibility checks.
4. Make eligible, published opportunities visible to students.
5. Let students track their own applications and interview progress.
6. Allow controlled bulk import of students and job offerings using Excel.
7. Provide operational dashboards and reports for the T&P team.
8. Support Admin and T&P team access through role and shared permission-group controls.
9. Preserve historical information when companies or offerings are no longer active.

## 3. Users and access roles

### 3.1 Admin

Admin has full system-management access. Admin responsibilities include:

- Manage company master records.
- Create, view, edit, activate, deactivate, and manage student records.
- Bulk import student records.
- Create, view, edit, publish, close, and manage job/internship offerings.
- Download the job-offering Excel template and import offerings.
- Configure eligibility criteria for each offering.
- Manage T&P team members.
- Assign and revoke T&P permission groups.
- View dashboards, application progress, and placement-related statistics.
- Review student-reported application outcomes and maintain verified placement outcomes.
- Review import history and errors.
- Review audit information.

Admin-only system functions, especially permission-group administration, must not be accidentally granted to ordinary T&P groups.

### 3.2 T&P team member

**Agreed:** T&P team members initially need the same operational capabilities as Admin. Access is controlled through shared permission groups, not one-off per-user permission overrides.

The discussion proposed these groups as examples:

- `T&P Full Access`
- `T&P Manager`
- `T&P Viewer`

The exact permission list for each group is **Not Yet Defined**. The system must retain protected Admin-only functions.

Admin can activate/deactivate T&P members and assign/revoke their permission group.

### 3.3 Student

Students can:

- Sign in using their Student ID and an initial password supplied by the institution.
- Change their initial password when required.
- View only published opportunities for which they satisfy the eligibility rules.
- View opportunity details, including company, role, type, eligibility, application link, and deadline.
- Bookmark opportunities.
- Track their own application status.
- Add an application date and personal notes.
- Maintain interview-round details and results.
- View their own tracked applications and bookmarks.

Students must not be able to edit the academic information used to determine eligibility. They must not be able to view or modify another student's private application records.

## 4. Authentication and account lifecycle

### 4.1 Login model

- Student login identifier: Student ID.
- Staff login identifier: staff email or staff login identifier; the proposed design uses email.
- Public self-registration is disabled.
- Accounts are created and managed by Admin.
- Inactive accounts must be denied access.

### 4.2 Initial student password

**Agreed:** Students receive an initial password rather than registering themselves.

The discussion considered one common initial password versus a unique generated temporary password for every student. A safer direction was recommended: use individual temporary passwords and force a password change on first login. The exact initial-password distribution process is **Not Yet Defined**.

The proposed user record includes `mustChangePassword`. Passwords must be stored as bcrypt hashes, never as plain text.

### 4.3 Session security

The proposed authentication design uses:

- Short-lived JWT access tokens.
- Secure refresh-token handling.
- Logout/revocation support.
- Server-side checks for account status and current permissions.

The exact token lifetimes, refresh-token storage strategy, cookie/header transport, and rotation/reuse policy are **Not Yet Defined**.

Permission changes should take effect without relying only on stale permission claims embedded in an old JWT. The backend should resolve the current role/group permissions when authorizing protected requests.

## 5. Student academic profile and eligibility

### 5.1 Student academic information

The Admin-maintained student profile needs information such as:

- Student ID
- Student name
- Branch
- Admission/batch year
- Graduation year
- CGPA
- Active backlog count
- Account/status information

The complete final student-field list, exact names, types, and validation limits are **Not Yet Defined**.

Student ID examples discussed:

| Student ID pattern | Year level described in the discussion |
|---|---|
| `S21XXXX` | Current final year |
| `S22XXXX` | Third year |
| `S23XXXX` | Second year |
| `S24XXXX` | First year |

This is an example of the current batch pattern, not a permanent hardcoded mapping. The academic year should be derived from admission year and the institution's academic calendar rather than relying on a fixed mapping that becomes stale.

The exact academic-calendar model and calculation rules remain **Not Yet Defined**. One unresolved option was whether the system calculates year automatically or Admin updates it annually.

### 5.2 Eligibility criteria

An offering may specify eligibility requirements such as:

- Academic year(s)
- Branch(es)
- Minimum CGPA
- Maximum active backlogs
- Graduation year(s)

Example discussed:

```json
{
  "academicYears": [3, 4],
  "branches": ["CSE", "ECE"],
  "minCGPA": 7.5,
  "maxActiveBacklogs": 0,
  "graduationYears": [2027, 2028]
}
```

This is an illustrative eligibility object from the design discussion, not a finalized database contract.

### 5.3 Eligibility enforcement

- The backend is the source of truth for eligibility.
- The frontend may filter or display opportunities, but frontend checks are not security controls.
- Student identity must come from the authenticated session/token.
- A student-facing eligible-opportunities endpoint must not trust an arbitrary `studentId` supplied by the browser.
- Academic data used in eligibility is Admin-maintained.
- The backend must validate eligibility when a student attempts to create an application/tracking record, not only when the list is displayed.

The exact boundary between an application link click, an “Interested” tracking record, and a formal “Applied” record is **Not Yet Defined**.

## 6. Company master and job offerings

### 6.1 Company master

A company is a reusable master record. The user proposed the exact collection name:

```text
rgukt_master_companies
```

The earlier backend design draft used `companies`. This naming difference has not been resolved and must be settled before schema implementation. Do not silently choose one name in production code.

A company master may contain company identity and profile details such as company code, company name, website, industry, location, description, logo, and active/inactive status. The exact final fields are **Not Yet Defined**.

Company management rules:

- A company must exist in the master before an offering can reference it.
- Adding a company does not automatically create a job or internship offering.
- One company can have multiple offerings.
- Deactivating a company must not erase its previous offerings or application history.

### 6.2 Job/internship offerings

An offering is one specific opportunity from a company. It is separate from the company master.

An offering may contain:

- Company reference
- Job title/role
- Description
- Opportunity type (for example, full-time or internship)
- Application link
- Location and work mode
- CTC or stipend information
- Deadline
- Eligibility criteria
- Publication/lifecycle status
- Creator/updater information

The final list of fields and allowed values is **Not Yet Defined**.

The proposed lifecycle statuses were:

- `DRAFT`
- `PUBLISHED`
- `CLOSED`
- `EXPIRED`
- `CANCELLED`
- `ARCHIVED` (suggested as a lifecycle/archive state)

The final status enum and transition rules are **Not Yet Defined**.

## 7. Excel imports

### 7.1 Student bulk import

**Agreed:** Student bulk import creates new students and skips existing Student IDs.

- Existing students must not be silently overwritten.
- Existing academic data such as CGPA, branch, or backlog count must not be changed by a duplicate row.
- The import result should distinguish created records, skipped duplicates, invalid rows, and failed rows.
- Admin can still manage an individual student through normal CRUD operations.

Expected summary concepts:

- Total rows
- Created
- Skipped duplicates
- Invalid
- Failed

The exact template columns, file-size limits, duplicate matching rules beyond Student ID, and import transaction strategy are **Not Yet Defined**.

### 7.2 Job-offering import

The offering import workflow discussed:

1. Admin maintains the company master.
2. Admin downloads a job-offering Excel template.
3. The template's company field should refer only to companies already present in the master list.
4. Admin fills the template and uploads it.
5. Backend validates rows and company references.
6. The UI displays a preview with valid and invalid rows.
7. Admin reviews the result and confirms the import.
8. The system stores an import batch/history and row-level errors.
9. Re-uploading the same file must not silently overwrite existing offerings.

Unknown companies must first be added to the company master. The exact duplicate-detection key for offerings is **Not Yet Defined**.

### 7.3 Shared import infrastructure

Student and offering imports may share infrastructure for file handling, preview, batch tracking, and error reporting. They must retain separate validation and processing rules.

## 8. Application tracking and outcomes

### 8.1 Student application statuses

The status values discussed are:

1. `Interested`
2. `Applied`
3. `Online Assessment`
4. `Interview`
5. `Selected`
6. `Rejected`

The final stored enum casing and allowed transition graph are **Not Yet Defined**.

A student application/tracking record should support:

- Student reference
- Offering reference
- Current status
- Application date
- Personal notes
- Interview rounds and results
- Status update time

A student should normally have at most one tracking record for a given offering. The proposed database design included a unique compound index on student and offering; this index is proposed, not yet finalized.

### 8.2 Student-reported vs verified outcome

A student marking an application as `Selected` is a **student-reported status**. It must not automatically count as a verified placement.

The system must distinguish:

- Student-reported application progress.
- Admin-verified placement outcome.

Admin can review and verify outcomes. The exact verification fields, verification statuses, evidence process, and permissions are **Not Yet Defined**.

### 8.3 Status history

Maintaining a complete history of status changes was raised as a decision question. It has not been confirmed. The design must not assume that only the latest status is sufficient or that a history collection has been finalized.

## 9. Dashboards and reporting

Admin/T&P dashboards should cover:

- Total companies.
- Total and active opportunities.
- Student counts.
- Application counts.
- Student application progress.
- Interviews, selections, and rejections.
- Admin-verified placement outcomes.
- Year-wise and branch-wise analysis.
- Opportunity type analysis.
- Applications by company and academic year.
- Trends over time.
- Recent imports and import results.
- Upcoming deadlines.

Important data limitation:

> An Excel upload of job offerings does not tell the system which students actually applied. Application-progress metrics depend on application records maintained by students or another explicitly defined source.

The exact metric definitions, date boundaries, filters, and dashboard aggregation rules are **Not Yet Defined**.

## 10. Other discussed capabilities

These were identified as useful project capabilities, but their exact behavior and priority are not fully specified:

- Search and filtering.
- Bookmarks.
- Deadline reminders.
- Notifications.
- Excel export.
- Import history and row-level error review.
- Audit history.
- Student profile view.
- Recent activity.
- Analytics and trends.

Do not assume that a reminder scheduler, email/SMS provider, or external placement portal integration has been selected.

## 11. System architecture

### 11.1 High-level architecture

The intended architecture is a React frontend communicating with a Node.js/Express REST API. The API uses MongoDB through Mongoose.

```text
Admin / T&P browser                 Student browser
        |                                  |
        +--------------- React ------------+
                         |
                    HTTP / JSON
                         |
                  Express API
                         |
          Authentication / Authorization
                         |
                Feature modules
                         |
             Services and validation
                         |
                   Mongoose
                         |
                     MongoDB
```

Excel files are uploaded by Admin to the backend import workflow. The backend parses and validates the file, previews results, and processes the confirmed rows.

### 11.2 Technology stack

| Layer | Technology discussed | Status |
|---|---|---|
| Frontend | React | Proposed/used in prototype |
| Frontend build tool | Vite | Used in generated prototype |
| Frontend routing | Not Yet Defined | Not selected |
| UI icons | Lucide React | Used in generated prototype |
| Data grid | AG Grid React | Used in generated prototype |
| Charts | Recharts | Used in generated prototype |
| Backend runtime | Node.js | Proposed |
| Backend framework | Express.js | Proposed |
| Language | JavaScript | Proposed |
| Database | MongoDB | Proposed |
| ODM | Mongoose | Proposed |
| Authentication | JWT | Proposed |
| Password hashing | bcrypt | Proposed |
| Excel processing | ExcelJS | Proposed |
| Request validation | Zod | Proposed |
| Logging | Winston | Proposed |
| API documentation | Swagger/OpenAPI | Proposed |
| API prefix | `/api/v1` | Proposed |

Hosting provider, deployment topology, CI/CD, testing framework, and production monitoring are **Not Yet Defined**.

## 12. Backend module responsibilities

The proposed feature-based modules are:

| Module | Responsibility |
|---|---|
| `auth` | Login, refresh, logout, current user, password change/reset |
| `users` | Admin/T&P/student user accounts, activation, role/group assignment |
| `students` | Student academic profiles, CRUD, student import/export |
| `companies` | Company master CRUD and activation |
| `offerings` | Job/internship offering CRUD, eligibility, publishing and lifecycle |
| `applications` | Student application tracking, notes, interviews, status and verification |
| `bookmarks` | Student saved opportunities |
| `imports` | Excel templates, preview, validation, confirmation, history and errors |
| `notifications` | User notifications and read state |
| `dashboard` | Aggregated statistics and reports |
| `audit-logs` | Record important administrative and security actions |

These are proposed module boundaries. Detailed service/controller/repository class names and code contracts are **Not Yet Defined**.

## 13. Frontend screens and responsibilities

### 13.1 Admin/T&P screens

The intended Admin navigation and screens include:

- Dashboard
- Job Offerings
- Companies
- Students
- Team & Permissions
- Analytics
- Excel Imports
- Settings

The generated React dashboard prototype includes:

- Sidebar and workspace selector.
- User profile and notifications area.
- KPI cards for companies, active offerings, applications, and verified selections.
- Placement activity chart.
- Opportunity distribution by academic year.
- Recent job-offering table using AG Grid.
- Recent activity panel.
- Upcoming deadlines panel.
- Search, filter, export, and add-offering actions.

**Prototype limitation:** The generated screen uses local mock data. It is not yet connected to the backend. Navigation items and buttons are primarily UI interactions and do not imply that all destination pages or backend actions have been implemented.

### 13.2 Student screens

The student-side screens discussed or implied by agreed capabilities are:

- Login.
- Eligible opportunities list.
- Opportunity details.
- Bookmarks.
- My applications.
- Application detail/edit tracking.
- Student profile.
- Password change.

Detailed wireframes, component inventory, and final route names are **Not Yet Defined**.

## 14. End-to-end workflows

### 14.1 Admin creates a company and offering

1. Admin signs in.
2. Admin creates or selects a company master record.
3. Admin creates a specific job/internship offering under that company.
4. Admin defines eligibility and deadline information.
5. Admin saves it as a draft.
6. Admin publishes it.
7. The backend makes it available to students who satisfy eligibility.

### 14.2 Admin imports job offerings

1. Admin downloads the offering template.
2. Admin selects companies that already exist in the company master.
3. Admin uploads the completed file.
4. Backend parses and validates rows.
5. Backend returns a preview and row-level errors.
6. Admin confirms the import.
7. Backend creates valid offerings and stores the batch result.
8. Existing offerings are not silently overwritten.

### 14.3 Admin imports students

1. Admin uploads the student file.
2. Backend validates required student fields and Student IDs.
3. Existing Student IDs are skipped.
4. New valid students are created.
5. Invalid/failed rows are reported.
6. Existing academic records are not silently updated.

### 14.4 Student discovers and tracks an opportunity

1. Student logs in with Student ID and initial password.
2. Student changes the initial password if required.
3. Frontend requests eligible published opportunities.
4. Backend identifies the student from the authenticated session.
5. Backend evaluates the student's Admin-maintained academic profile against the offering's criteria.
6. Student opens an opportunity and bookmarks it or starts tracking an application.
7. Student updates status, application date, notes, and interview details.
8. Backend verifies ownership and validates the request before saving.

### 14.5 Admin reviews application outcomes

1. Admin opens application reporting.
2. Backend aggregates application records.
3. Student-reported statuses are shown as such.
4. Admin reviews a claimed selection.
5. Admin records a separate verified outcome when appropriate.
6. Dashboard placement metrics use the verified outcome, not an unverified student status.

## 15. Cross-module dependencies

| Module | Depends on |
|---|---|
| Auth | Users, permission groups, refresh-token/session records |
| Users | Permission groups |
| Students | Users |
| Companies | Users/audit logging |
| Offerings | Companies, users, eligibility rules |
| Applications | Students, offerings, users |
| Bookmarks | Students, offerings |
| Imports | Users, students and/or companies/offerings |
| Notifications | Users; optionally offerings/applications as references |
| Dashboard | Companies, students, offerings, applications, verified outcomes |
| Audit logs | Users and actions from other modules |

## 16. API communication and integration

The proposed API prefix is `/api/v1`. The frontend sends HTTP requests with JSON payloads for normal CRUD operations and multipart form data for Excel file uploads.

Expected integration principles:

- Authenticated requests carry an access token using the final agreed transport mechanism.
- Backend middleware authenticates the caller.
- Authorization middleware checks role and current permission-group access.
- Request validation runs before business logic.
- Controllers translate HTTP requests into service calls.
- Services enforce business rules and coordinate persistence.
- Mongoose models read/write MongoDB documents.
- Controllers return a consistent JSON response structure.

The exact response envelope, pagination contract, token transport, API request schemas, and error-code catalogue are **Not Yet Defined**. See `DATABASE_AND_IMPLEMENTATION.md` for the proposed endpoint inventory and explicit gaps.

## 17. Security and data integrity rules

1. Never store plain-text passwords.
2. Reject inactive users.
3. Disable public registration unless explicitly approved later.
4. Do not trust a student ID supplied by a student browser to access another student's data.
5. Enforce eligibility in the backend.
6. Do not allow students to change Admin-maintained academic fields.
7. Enforce application ownership.
8. Keep student-reported and Admin-verified placement outcomes separate.
9. Avoid silent overwrites during imports.
10. Preserve historical records when companies are deactivated.
11. Preserve offering/application history when an offering is archived.
12. Protect the last active full-access Admin from accidental deactivation or permission removal. This safeguard was proposed and should be retained in the authorization design.
13. Resolve current permissions server-side so group changes are effective promptly.

## 18. Decisions still required

The following items were explicitly raised but remain unresolved in the available discussion:

| Item | Current status |
|---|---|
| Exact company collection name: `rgukt_master_companies` vs `companies` | Not Yet Defined |
| Full exact MongoDB schema and field definitions | Not Yet Defined |
| Academic year: automatic calculation vs annual Admin update | Not Yet Defined |
| Offering deletion/archive policy | Not Yet Defined |
| Common initial password vs unique temporary password per student | Not Yet Defined; unique temporary password was recommended |
| Application status history: full history vs current status only | Not Yet Defined |
| Exact T&P permission list for each shared group | Not Yet Defined |
| Exact import template columns and duplicate key for offerings | Not Yet Defined |
| Exact API request/response contracts | Not Yet Defined |
| Exact frontend routes and complete student/admin page designs | Not Yet Defined |
| Verified placement workflow and evidence requirements | Not Yet Defined |
| Notification channels and reminder scheduling | Not Yet Defined |
| Deployment, hosting, testing and CI/CD choices | Not Yet Defined |

## 19. Implementation status

| Area | Status based on the discussion |
|---|---|
| Product concept and core user roles | Discussed |
| Core business requirements | Discussed |
| Key business rules | Partially agreed |
| MongoDB collection design | Proposed, not finalized |
| Exact database schema | Not finalized |
| Backend folder architecture | Proposed |
| API inventory | Proposed, contracts not finalized |
| Backend implementation | Not established as implemented |
| Admin React dashboard prototype | Generated with mock data |
| Student frontend | Not Yet Defined |
| Frontend/backend integration | Not Yet Implemented |
| Deployment | Not Yet Defined |

## 20. Source-of-truth rule for future implementation

Before writing production models or migrations:

1. Resolve the outstanding decisions in Section 18.
2. Finalize the exact MongoDB collection names and every field.
3. Specify field types, required/optional status, defaults, enums, validation, and indexes.
4. Freeze API request/response contracts.
5. Map frontend forms and tables to those contracts.
6. Implement and test one feature module at a time.

Do not treat illustrative JSON, proposed field lists, or the mock dashboard as proof of a finalized database or working API.
