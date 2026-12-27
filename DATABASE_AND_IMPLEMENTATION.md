# DATABASE_AND_IMPLEMENTATION.md

## 1. Purpose and accuracy rules

This document describes the proposed MongoDB data model, backend architecture, API inventory, frontend implementation, and three-layer data mapping for the standalone Job Application Tracker.

It follows the project discussion and deliberately distinguishes finalized decisions from proposals.

### 1.1 Critical schema status

**No complete database schema was finalized in the available project discussion.** The earlier design was a proposed MongoDB/Mongoose collection model. It did not define every field's BSON/Mongoose type, required/optional status, nullability, default, validation, primary/foreign key implementation, or index.

Therefore:

- The database objects below are **proposed collections**, not approved SQL tables.
- MongoDB documents do not have relational SQL primary-key/foreign-key constraints in the same way as a relational database. MongoDB normally uses `_id` and references stored as ObjectIds or other values; exact reference types are **Not Yet Defined**.
- Do not invent SQL data types or pretend a Mongoose schema has been finalized.
- Fields explicitly mentioned in discussion are listed, but their exact schema definitions remain **Not Yet Defined** unless stated otherwise.
- The user-proposed company collection name `rgukt_master_companies` conflicts with the earlier draft name `companies`; this must be resolved before implementation.

## 2. Database technology and conventions

| Item | Current design |
|---|---|
| Database | MongoDB |
| ODM | Mongoose |
| Storage model | Collections containing documents |
| Primary document identifier | MongoDB `_id` is expected by the platform; application-level schema details are Not Yet Defined |
| Relationships | References between documents are proposed |
| Timestamps | `createdAt` and `updatedAt` were proposed for several collections |
| Soft deletion/archive | Preferred direction for preserving history; exact fields and policy Not Yet Defined |
| Naming convention | Not Yet Defined, except the user's proposed `rgukt_master_companies` name |

No SQL DDL, migration scripts, or finalized Mongoose schema files have been produced in the discussion.

## 3. Proposed collection inventory

The earlier backend design proposed these 11 collections:

1. `users`
2. `students`
3. `permissionGroups`
4. `companies` — name unresolved against `rgukt_master_companies`
5. `jobOfferings`
6. `applications`
7. `bookmarks`
8. `uploadBatches`
9. `notifications`
10. `auditLogs`
11. `refreshTokens`

These names are a proposed inventory, not a finalized schema contract.

## 4. Collection-by-collection data dictionary

### 4.1 `users`

**Purpose:** Central identity and authentication collection for Admin, T&P members, and Students.

| Field discussed | Purpose | Type | Required / nullable | Default / constraint |
|---|---|---|---|---|
| `_id` | MongoDB document identifier | Not Yet Defined at application-schema level | Not Yet Defined | MongoDB supplies document identity |
| `loginId` | Student ID for students; staff login identifier for staff | Not Yet Defined | Not Yet Defined | Unique login behavior is required; exact index not finalized |
| `email` | Staff email / optional email | Not Yet Defined | Optional was proposed | Uniqueness and null handling Not Yet Defined |
| `passwordHash` | bcrypt password hash | Not Yet Defined | Required for password login is implied | Must never contain plain-text password |
| `name` | Display name | Not Yet Defined | Not Yet Defined | Not Yet Defined |
| `role` | `ADMIN`, `TPO_MEMBER`, or `STUDENT` | Enum/string type Not Yet Defined | Not Yet Defined | Allowed values discussed; exact schema enum not frozen |
| `permissionGroupId` | Shared permission group assigned to a T&P user | Reference type Not Yet Defined | Optional for roles without a group | Relationship proposed |
| `mustChangePassword` | Forces initial password change | Boolean was implied by name | Not Yet Defined | Default Not Yet Defined |
| `status` | Account status such as `ACTIVE` / `INACTIVE` | Enum/string type Not Yet Defined | Not Yet Defined | Active/inactive behavior agreed |
| `lastLoginAt` | Last successful login time | Date type not finalized | Optional implied | Not Yet Defined |
| `createdBy` | User who created the account | Reference type Not Yet Defined | Not Yet Defined | Not Yet Defined |
| `createdAt` | Creation timestamp | Date type not finalized | Not Yet Defined | Timestamp proposed |
| `updatedAt` | Last update timestamp | Date type not finalized | Not Yet Defined | Timestamp proposed |

**Constraints and behavior discussed:**

- Student `loginId` uses Student ID.
- Staff login is expected to use email/staff login.
- Public registration is disabled.
- Inactive accounts cannot authenticate.
- Passwords are hashed with bcrypt.
- T&P permission changes should be checked against current group membership.
- Protect the last active full-access Admin from lockout.

**Indexes:** Unique index for `loginId` is a likely requirement, but the exact index definition and handling of optional email are **Not Yet Defined**.

### 4.2 `students`

**Purpose:** Admin-maintained academic profile used by eligibility checks and student-facing features.

| Field discussed | Purpose | Type | Required / nullable | Default / constraint |
|---|---|---|---|---|
| `_id` | MongoDB document identifier | Not Yet Defined at application-schema level | Not Yet Defined | MongoDB document identity |
| `userId` | Link to corresponding `users` document | Reference type Not Yet Defined | Required relationship is proposed | One student profile per student user was proposed |
| `studentId` | Institution Student ID | Not Yet Defined | Required by business use | Must identify a student; uniqueness expected, exact index Not Yet Defined |
| `branch` | Academic branch | Not Yet Defined | Not Yet Defined | Not Yet Defined |
| `admissionYear` / batch year | Admission cohort | Not Yet Defined | Not Yet Defined | Field name was described as admission/batch year; exact canonical name Not Yet Defined |
| `graduationYear` | Expected graduation year | Not Yet Defined | Not Yet Defined | Used in eligibility |
| `CGPA` | Academic score | Numeric type not finalized | Not Yet Defined | Minimum-CGPA comparison required |
| `activeBacklogs` | Current active backlog count | Numeric type not finalized | Not Yet Defined | Maximum-backlog comparison required |
| `status` | Student record/account status | Not Yet Defined | Not Yet Defined | Account activation/deactivation discussed |
| `createdAt` | Creation timestamp | Date type not finalized | Not Yet Defined | Not Yet Defined |
| `updatedAt` | Update timestamp | Date type not finalized | Not Yet Defined | Not Yet Defined |

**Important rules:**

- Student academic data is Admin-maintained.
- Students cannot edit eligibility-related academic fields.
- Student ID examples indicate current year groups, but a static hardcoded mapping must not be used forever.
- Academic year should be derived from admission year and an academic calendar. The exact calculation/calendar model is **Not Yet Defined**.
- Student import skips existing Student IDs; it does not silently update their academic fields.

**Relationships:** `students.userId` references `users._id` in the proposed model.

**Indexes:** Unique `studentId` and unique `userId` were implied/recommended; exact index definitions are **Not Yet Defined**.

### 4.3 `permissionGroups`

**Purpose:** Reusable permission sets for T&P team members.

| Field discussed | Purpose | Type | Required / nullable | Default / constraint |
|---|---|---|---|---|
| `_id` | MongoDB document identifier | Not Yet Defined | Not Yet Defined | MongoDB document identity |
| `groupName` | Name of permission group | Not Yet Defined | Not Yet Defined | Examples below |
| `description` | Human-readable group description | Not Yet Defined | Optionality Not Yet Defined | Not Yet Defined |
| `permissions` | List of allowed permissions | Array element type Not Yet Defined | Not Yet Defined | Exact permission vocabulary Not Yet Defined |
| `isDefault` | Indicates default group | Boolean implied | Not Yet Defined | Not Yet Defined |
| `isSystem` | Indicates protected/system group | Boolean implied | Not Yet Defined | Not Yet Defined |
| `status` | Group active/inactive status | Not Yet Defined | Not Yet Defined | Not Yet Defined |
| `createdBy` | Creator reference | Not Yet Defined | Not Yet Defined | Not Yet Defined |
| `createdAt` | Creation timestamp | Not Yet Defined | Not Yet Defined | Timestamp proposed |
| `updatedAt` | Update timestamp | Not Yet Defined | Not Yet Defined | Timestamp proposed |

**Group examples discussed:**

- `T&P Full Access`
- `T&P Manager`
- `T&P Viewer`

The exact permissions assigned to each group are **Not Yet Defined**. Admin-only permission-group/system administration must remain protected.

**Relationship:** `users.permissionGroupId` references `permissionGroups._id` for T&P members.

### 4.4 Company master collection — `rgukt_master_companies` or `companies`

**Purpose:** Store reusable company records independently of job offerings.

**Naming conflict:**

- The user proposed `rgukt_master_companies`.
- The earlier backend draft called this collection `companies`.
- Final collection name: **Not Yet Defined**.

The following fields were proposed in the company-master discussion:

| Field discussed | Purpose | Type | Required / nullable | Default / constraint |
|---|---|---|---|---|
| `_id` | MongoDB document identifier | Not Yet Defined | Not Yet Defined | MongoDB document identity |
| `companyCode` | Internal company identifier/code | Not Yet Defined | Not Yet Defined | Uniqueness rule Not Yet Defined |
| `companyName` | Company name | Not Yet Defined | Not Yet Defined | Required for display/use is implied |
| `website` | Company website | Not Yet Defined | Optionality Not Yet Defined | Not Yet Defined |
| `description` | Company description | Not Yet Defined | Optionality Not Yet Defined | Not Yet Defined |
| `industry` | Industry/category | Not Yet Defined | Optionality Not Yet Defined | Not Yet Defined |
| `location` | Company location | Not Yet Defined | Optionality Not Yet Defined | Not Yet Defined |
| `logo` | Logo reference/URL | Not Yet Defined | Optionality Not Yet Defined | Storage approach Not Yet Defined |
| `status` | Active/inactive company status | Not Yet Defined | Not Yet Defined | Deactivation must preserve history |
| `createdBy` | Creator user reference | Not Yet Defined | Not Yet Defined | Not Yet Defined |
| `createdAt` | Creation timestamp | Not Yet Defined | Not Yet Defined | Timestamp proposed |
| `updatedAt` | Update timestamp | Not Yet Defined | Not Yet Defined | Timestamp proposed |

**Business rules:**

- A company must exist before an offering can reference it.
- One company can have many offerings.
- Adding a company does not create an offering.
- Deactivating a company must not delete its historical offerings or application records.

### 4.5 `jobOfferings`

**Purpose:** Store each individual job or internship opportunity offered by a company.

| Field discussed | Purpose | Type | Required / nullable | Default / constraint |
|---|---|---|---|---|
| `_id` | MongoDB document identifier | Not Yet Defined | Not Yet Defined | MongoDB document identity |
| `companyId` | Reference to company master | Reference type Not Yet Defined | Required relationship is implied | Must reference an existing company |
| `jobTitle` | Role/position title | Not Yet Defined | Not Yet Defined | Not Yet Defined |
| `description` | Opportunity description | Not Yet Defined | Optionality Not Yet Defined | Not Yet Defined |
| `opportunityType` | Full-time, internship, etc. | Not Yet Defined | Not Yet Defined | Exact enum Not Yet Defined |
| `applicationLink` | External application URL | Not Yet Defined | Optionality Not Yet Defined | Not Yet Defined |
| `location` | Work location | Not Yet Defined | Optionality Not Yet Defined | Not Yet Defined |
| `workMode` | Work arrangement | Not Yet Defined | Optionality Not Yet Defined | Exact enum Not Yet Defined |
| `CTC` | Compensation package | Not Yet Defined | Optionality Not Yet Defined | Units/currency format Not Yet Defined |
| `stipend` | Internship stipend | Not Yet Defined | Optionality Not Yet Defined | Units/currency format Not Yet Defined |
| `deadline` | Application deadline | Date type not finalized | Not Yet Defined | Timezone behavior Not Yet Defined |
| `eligibility` | Eligibility criteria object | Embedded object proposed | Not Yet Defined | Example below |
| `status` | Offering lifecycle status | Enum/string type Not Yet Defined | Not Yet Defined | Candidate values below |
| `uploadBatchId` | Import batch reference | Reference type Not Yet Defined | Optional for manually created offerings is implied | Not Yet Defined |
| `createdBy` | Creator user reference | Reference type Not Yet Defined | Not Yet Defined | Not Yet Defined |
| `updatedBy` | Last updater reference | Reference type Not Yet Defined | Not Yet Defined | Not Yet Defined |
| `createdAt` | Creation timestamp | Date type not finalized | Not Yet Defined | Timestamp proposed |
| `updatedAt` | Update timestamp | Date type not finalized | Not Yet Defined | Timestamp proposed |

Eligibility example discussed:

```json
{
  "academicYears": [3, 4],
  "branches": ["CSE", "ECE"],
  "minCGPA": 7.5,
  "maxActiveBacklogs": 0,
  "graduationYears": [2027, 2028]
}
```

Candidate offering statuses:

- `DRAFT`
- `PUBLISHED`
- `CLOSED`
- `EXPIRED`
- `CANCELLED`
- `ARCHIVED` (suggested)

The final field names, enum values, lifecycle transitions, and deletion/archive policy are **Not Yet Defined**.

**Relationship:** `jobOfferings.companyId` references the company master document.

**Indexes:** Search/filter indexes and any uniqueness key for duplicate imports are **Not Yet Defined**. A duplicate offering must not be silently overwritten on re-upload.

### 4.6 `applications`

**Purpose:** Track one student's progress for one job offering.

| Field discussed | Purpose | Type | Required / nullable | Default / constraint |
|---|---|---|---|---|
| `_id` | MongoDB document identifier | Not Yet Defined | Not Yet Defined | MongoDB document identity |
| `studentId` | Student profile reference | Reference type Not Yet Defined | Required relationship is implied | Must belong to authenticated student for student actions |
| `offeringId` | Job offering reference | Reference type Not Yet Defined | Required relationship is implied | Must reference a valid offering |
| `status` | Current application status | Enum/string type Not Yet Defined | Not Yet Defined | Candidate statuses below |
| `applicationDate` | Date student applied | Date type not finalized | Optionality Not Yet Defined | Not Yet Defined |
| `notes` | Student's personal notes | Not Yet Defined | Optionality Not Yet Defined | Not Yet Defined |
| `interviewRounds` | Interview round details/results | Array/object structure Not Yet Defined | Optionality Not Yet Defined | Exact structure Not Yet Defined |
| `statusUpdatedAt` | Time current status was updated | Date type not finalized | Not Yet Defined | Not Yet Defined |
| `outcomeVerification` | Separate Admin verification information | Object proposed | Optionality Not Yet Defined | Exact fields/workflow Not Yet Defined |
| `createdAt` | Creation timestamp | Date type not finalized | Not Yet Defined | Timestamp proposed |
| `updatedAt` | Update timestamp | Date type not finalized | Not Yet Defined | Timestamp proposed |

Candidate statuses discussed:

- `Interested`
- `Applied`
- `Online Assessment`
- `Interview`
- `Selected`
- `Rejected`

The exact stored enum casing, allowed transitions, interview-round object, and verification object are **Not Yet Defined**.

**Important distinction:** `Selected` entered by a student is a student-reported status. It must not itself count as an Admin-verified placement.

**Proposed index:** Unique compound index on `(studentId, offeringId)` to prevent duplicate tracking records for the same student/offering pair. This was proposed, not finalized.

**Status history:** Whether to store every status change or only the latest status is **Not Yet Defined**.

### 4.7 `bookmarks`

**Purpose:** Store opportunities saved by students.

| Field discussed | Purpose | Type | Required / nullable | Default / constraint |
|---|---|---|---|---|
| `_id` | MongoDB document identifier | Not Yet Defined | Not Yet Defined | MongoDB document identity |
| `studentId` | Student profile reference | Reference type Not Yet Defined | Required relationship is implied | Not Yet Defined |
| `offeringId` | Offering reference | Reference type Not Yet Defined | Required relationship is implied | Not Yet Defined |
| `createdAt` | Bookmark creation time | Date type not finalized | Not Yet Defined | Timestamp proposed |

**Proposed index:** Unique compound index on `(studentId, offeringId)` to prevent duplicate bookmarks. Exact index definition is **Not Yet Defined**.

### 4.8 `uploadBatches`

**Purpose:** Track each student or job-offering Excel import.

| Field discussed | Purpose | Type | Required / nullable | Default / constraint |
|---|---|---|---|---|
| `_id` | MongoDB document identifier | Not Yet Defined | Not Yet Defined | MongoDB document identity |
| `fileName` | Uploaded file name | Not Yet Defined | Not Yet Defined | Not Yet Defined |
| `uploadedBy` | Admin user reference | Reference type Not Yet Defined | Not Yet Defined | Not Yet Defined |
| `totalRows` | Total parsed rows | Numeric type not finalized | Not Yet Defined | Not Yet Defined |
| `validRows` | Rows passing validation | Numeric type not finalized | Not Yet Defined | Not Yet Defined |
| `invalidRows` | Rows failing validation | Numeric type not finalized | Not Yet Defined | Not Yet Defined |
| `createdCount` | New records created | Numeric type not finalized | Not Yet Defined | Not Yet Defined |
| `updatedCount` | Records updated, if any | Numeric type not finalized | Not Yet Defined | Student duplicate imports must not silently update; offering update behavior is not finalized |
| `skippedCount` | Rows skipped, including duplicate students | Numeric type not finalized | Not Yet Defined | Not Yet Defined |
| `status` | Import lifecycle status | Not Yet Defined | Not Yet Defined | Exact values Not Yet Defined |
| `createdAt` | Batch creation time | Date type not finalized | Not Yet Defined | Timestamp proposed |
| `updatedAt` | Last batch update time | Date type not finalized | Not Yet Defined | Timestamp proposed |

**Row-level errors:** Row-level validation errors were required by the import workflow, but their storage structure was not finalized. They may be embedded or stored separately; no separate collection was agreed.

**Import categories:** Student and offering imports share infrastructure but use different validation rules. A field identifying import type is needed conceptually, but its exact name and schema were not specified; mark **Not Yet Defined**.

### 4.9 `notifications`

**Purpose:** Store notifications for users.

| Field discussed | Purpose | Type | Required / nullable | Default / constraint |
|---|---|---|---|---|
| `_id` | MongoDB document identifier | Not Yet Defined | Not Yet Defined | MongoDB document identity |
| `userId` | Recipient user reference | Reference type Not Yet Defined | Not Yet Defined | Not Yet Defined |
| `title` | Notification title | Not Yet Defined | Not Yet Defined | Not Yet Defined |
| `message` | Notification body | Not Yet Defined | Not Yet Defined | Not Yet Defined |
| `type` | Notification category | Not Yet Defined | Not Yet Defined | Allowed values Not Yet Defined |
| `referenceId` | Related record identifier | Not Yet Defined | Optionality Not Yet Defined | Reference target/type Not Yet Defined |
| `isRead` | Read/unread state | Boolean implied | Not Yet Defined | Default Not Yet Defined |
| `createdAt` | Notification creation time | Date type not finalized | Not Yet Defined | Timestamp proposed |

Notification triggers, delivery channels, retention, and read-state API are **Not Yet Defined**.

### 4.10 `auditLogs`

**Purpose:** Record important system actions for accountability and troubleshooting.

| Field discussed | Purpose | Type | Required / nullable | Default / constraint |
|---|---|---|---|---|
| `_id` | MongoDB document identifier | Not Yet Defined | Not Yet Defined | MongoDB document identity |
| `userId` | Actor user reference | Reference type Not Yet Defined | Not Yet Defined | Not Yet Defined |
| `action` | Action performed | Not Yet Defined | Not Yet Defined | Vocabulary Not Yet Defined |
| `module` | Module affected | Not Yet Defined | Not Yet Defined | Vocabulary Not Yet Defined |
| `recordId` | Affected record identifier | Not Yet Defined | Optionality Not Yet Defined | Not Yet Defined |
| `changes` | Change details/diff | Object structure Not Yet Defined | Optionality Not Yet Defined | Sensitive-field redaction rules Not Yet Defined |
| `ipAddress` | Request source address | Not Yet Defined | Optionality Not Yet Defined | Collection/privacy policy Not Yet Defined |
| `createdAt` | Event time | Date type not finalized | Not Yet Defined | Timestamp proposed |

The exact list of auditable events, retention policy, and sensitive-data handling are **Not Yet Defined**.

### 4.11 `refreshTokens`

**Purpose:** Support refresh-token sessions and logout/revocation.

The earlier proposal named this collection but did not define its fields.

| Field | Purpose | Type | Required / nullable | Default / constraint |
|---|---|---|---|---|
| All fields | Token/session record structure | **Not Yet Defined** | **Not Yet Defined** | **Not Yet Defined** |

At minimum, the implementation will need a secure way to associate a refresh session with a user and revoke/expire it, but exact field names, token hashing, expiry, rotation, device/session metadata, and indexes were not discussed. They must be designed and approved before implementation rather than invented in this document.

## 5. Relationships between proposed collections

```text
users
  |-- students.userId
  |-- users.permissionGroupId --> permissionGroups
  |-- jobOfferings.createdBy / updatedBy
  |-- uploadBatches.uploadedBy
  |-- notifications.userId
  |-- auditLogs.userId
  `-- refreshTokens (user relationship not yet specified as a field)

company master
  `-- jobOfferings.companyId
         |-- applications.offeringId
         `-- bookmarks.offeringId

students
  |-- applications.studentId
  `-- bookmarks.studentId

uploadBatches
  `-- jobOfferings.uploadBatchId (proposed)
```

### 5.1 Relationship summary

| Parent | Child | Relationship | Status |
|---|---|---|---|
| `users` | `students` | One user to one student profile | Proposed |
| `permissionGroups` | `users` | One group to many T&P users | Proposed |
| Company master | `jobOfferings` | One company to many offerings | Agreed business relationship |
| `students` | `applications` | One student to many application records | Agreed business relationship |
| `jobOfferings` | `applications` | One offering to many application records | Agreed business relationship |
| `students` | `bookmarks` | One student to many bookmarks | Agreed business relationship |
| `jobOfferings` | `bookmarks` | One offering to many bookmarks | Agreed business relationship |
| `uploadBatches` | `jobOfferings` | One import batch may create multiple offerings | Proposed |
| `users` | `uploadBatches` | One user may upload multiple batches | Proposed |
| `users` | `notifications` | One user may receive many notifications | Proposed |
| `users` | `auditLogs` | One user may create many audit events | Proposed |
| `users` | `refreshTokens` | User/session relationship | Not Yet Defined |

## 6. Indexes and database-level configuration

Only two specific compound-index ideas were mentioned:

| Collection | Proposed index | Purpose | Status |
|---|---|---|---|
| `applications` | Unique `(studentId, offeringId)` | Prevent duplicate application tracking for the same student and offering | Proposed |
| `bookmarks` | Unique `(studentId, offeringId)` | Prevent duplicate bookmarks | Proposed |

Other likely index candidates such as unique Student ID, user login ID, company code, status/deadline filters, and dashboard query indexes were not finalized. They are **Not Yet Defined**, and should be chosen after query patterns and exact schema are approved.

MongoDB collection validators, collation, TTL indexes, sharding, read/write concerns, transaction usage, and backup/retention policy are **Not Yet Defined**.

## 7. Backend architecture

### 7.1 Proposed backend stack

- Node.js
- Express.js
- JavaScript
- MongoDB
- Mongoose
- JWT
- bcrypt
- ExcelJS
- Zod
- Winston
- Swagger/OpenAPI
- API prefix: `/api/v1`

These are proposed technology choices, not evidence that a complete backend has already been implemented.

### 7.2 Proposed folder structure

```text
job-application-tracker-be/
├── src/
│   ├── config/
│   │   ├── db.js
│   │   ├── env.js
│   │   └── cors.js
│   ├── modules/
│   │   ├── auth/
│   │   ├── users/
│   │   ├── students/
│   │   ├── companies/
│   │   ├── offerings/
│   │   ├── applications/
│   │   ├── bookmarks/
│   │   ├── imports/
│   │   ├── notifications/
│   │   ├── dashboard/
│   │   └── audit-logs/
│   ├── middlewares/
│   │   ├── auth.middleware.js
│   │   ├── permission.middleware.js
│   │   ├── validate.middleware.js
│   │   ├── error.middleware.js
│   │   └── upload.middleware.js
│   ├── utils/
│   │   ├── ApiResponse.js
│   │   ├── ApiError.js
│   │   ├── asyncHandler.js
│   │   └── pagination.js
│   ├── constants/
│   │   ├── roles.js
│   │   ├── permissions.js
│   │   └── application-status.js
│   ├── app.js
│   └── server.js
├── tests/
├── .env
├── .env.example
├── .gitignore
├── package.json
└── README.md
```

Each feature module was expected to contain model, routes, controller, service, and validation files. Exact filenames and repository pattern are **Not Yet Defined**. Mongoose models can perform persistence directly; a separate repository layer has not been finalized.

### 7.3 Responsibilities by backend layer

| Layer | Responsibility |
|---|---|
| Routes | Declare HTTP method/path and connect middleware/controller |
| Middleware | Authentication, authorization, request validation, upload handling |
| Controller | Read request parameters/body, call service, send HTTP response |
| Service | Enforce business rules and coordinate data access |
| Model | Define Mongoose schema and interact with MongoDB |
| Validation | Validate request payloads and query parameters |
| Utility | Shared response, error, async, and pagination helpers |
| Config | Database connection, environment, CORS |
| Constants | Roles, permission names, application statuses |

No individual service/controller/model implementation has been confirmed as written. Exact names and method signatures are **Not Yet Defined**.

## 8. Backend module implementation logic

### 8.1 Auth module

Responsibilities:

- Login by Student ID for students and staff identifier/email for staff.
- Verify password hash.
- Reject inactive accounts.
- Return access token and refresh-session information.
- Refresh access token.
- Logout/revoke refresh session.
- Return current authenticated user.
- Force initial password change when `mustChangePassword` is true.

Data involved: `users`, `permissionGroups`, `refreshTokens`.

Password hashing: bcrypt. JWT expiry, refresh-token transport and exact payload are **Not Yet Defined**.

### 8.2 Users and permissions modules

Responsibilities:

- Create/list/view/update user accounts.
- Activate/deactivate accounts.
- Assign or revoke T&P permission groups.
- Resolve permissions at request time.
- Prevent removal/deactivation of the last active full-access Admin.

Data involved: `users`, `permissionGroups`, `auditLogs`.

The exact permission matrix and protected action list are **Not Yet Defined**.

### 8.3 Students module

Responsibilities:

- Create and manage student academic profiles.
- Search/filter students.
- Activate/deactivate student accounts.
- Import students in bulk.
- Skip existing Student IDs during import.
- Export student data if enabled.

Data involved: `users`, `students`, `uploadBatches`, `auditLogs`.

A student profile is linked to the authentication user. Student academic data is not editable by the student.

### 8.4 Companies module

Responsibilities:

- Create, list, view, update, activate/deactivate company master records.
- Provide valid company choices to the offering form and Excel template.
- Preserve historical references when a company is inactive.

Data involved: company master collection and `auditLogs`.

Final company collection name remains unresolved.

### 8.5 Offerings module

Responsibilities:

- Create and edit individual opportunities.
- Associate an offering with an existing company.
- Define eligibility criteria.
- Publish/close/cancel/archive offerings according to final lifecycle rules.
- List offerings for Admin/T&P.
- Return only eligible published opportunities to a student.
- Prevent silent overwrite during import.

Data involved: company master, `jobOfferings`, `students`, `applications`, `bookmarks`, `uploadBatches`.

Eligibility must be enforced in the backend using the authenticated student's academic record.

### 8.6 Applications module

Responsibilities:

- Create a student's tracking record for an offering.
- Return the authenticated student's application list.
- Update status, application date, notes, interview rounds.
- Return application data to authorized Admin/T&P users.
- Record Admin verification separately from student-reported status.

Data involved: `applications`, `students`, `jobOfferings`, `users`, and possibly `auditLogs`.

Ownership must be enforced on every student request. Status history is not finalized.

### 8.7 Bookmarks module

Responsibilities:

- Add a bookmark.
- List the authenticated student's bookmarks.
- Remove a bookmark.
- Prevent duplicate student/offering bookmark pairs.

Data involved: `bookmarks`, `students`, `jobOfferings`.

### 8.8 Imports module

Responsibilities:

- Download student/offering templates.
- Accept Excel upload.
- Parse and validate rows.
- Return preview with row-level errors.
- Confirm import.
- Store batch summary and history.
- Display import details/errors.

Data involved: `uploadBatches`, `students`, `users`, company master, `jobOfferings`.

Student and offering import validators must remain separate. Student duplicates are skipped, not updated. Offering duplicate handling must be finalized before implementation.

### 8.9 Notifications module

Responsibilities: create/list/read notifications.

Data involved: `notifications`, `users`, and optional references to other modules.

Notification events, delivery methods, and scheduling are **Not Yet Defined**.

### 8.10 Dashboard module

Responsibilities: aggregate company, student, offering, application, interview, selection, rejection, and verified-placement information.

Data involved: company master, `students`, `jobOfferings`, `applications`.

Dashboard must distinguish student-reported `Selected` from verified placement outcomes.

### 8.11 Audit logs module

Responsibilities: record important actions such as account changes, permission changes, imports, offering changes, and outcome verification.

Data involved: `auditLogs`, `users`.

The complete event catalogue and retention policy are **Not Yet Defined**.

## 9. API inventory

### 9.1 API contract status

The following endpoint paths are the proposed API inventory from the architecture discussion. HTTP methods are shown where the prior design specified or clearly proposed them. Exact request fields, response JSON, status codes, pagination names, and error codes were not finalized.

A route in this list is not proof that the endpoint has been implemented.

### 9.2 Authentication APIs

| Method | Endpoint | Purpose | Data |
|---|---|---|---|
| POST | `/api/v1/auth/login` | Authenticate student/staff | `users`, `permissionGroups` |
| POST | `/api/v1/auth/refresh` | Refresh access token | `refreshTokens`, `users` |
| POST | `/api/v1/auth/logout` | Revoke session | `refreshTokens` |
| GET | `/api/v1/auth/me` | Current user/profile | `users`, `permissionGroups`, optionally `students` |
| PATCH | `/api/v1/auth/change-password` | Change password | `users` |
| POST | `/api/v1/auth/forgot-password` | Start password recovery | `users` |
| POST | `/api/v1/auth/reset-password` | Complete password reset | `users` |

Request/response contracts: **Not Yet Defined**.

### 9.3 Users and permission APIs

| Method | Endpoint | Purpose |
|---|---|---|
| POST | `/api/v1/users` | Create user |
| GET | `/api/v1/users` | List/search users |
| GET | `/api/v1/users/:id` | Get user |
| PATCH | `/api/v1/users/:id` | Update user |
| PATCH | `/api/v1/users/:id/status` | Activate/deactivate user |
| PATCH | `/api/v1/users/:id/permissions` | Assign/revoke permission group |

These are proposed route shapes. Permission-group CRUD endpoints and exact HTTP methods were not fully specified: **Not Yet Defined**.

### 9.4 Student APIs

| Method | Endpoint | Purpose |
|---|---|---|
| POST | `/api/v1/students` | Create student |
| GET | `/api/v1/students` | List/search students |
| GET | `/api/v1/students/:id` | Get student |
| PATCH | `/api/v1/students/:id` | Update student |
| PATCH | `/api/v1/students/:id/status` | Activate/deactivate student |
| POST | `/api/v1/students/import/preview` | Preview student import |
| POST | `/api/v1/students/import/confirm` | Confirm student import |
| GET | `/api/v1/students/export` | Export student data |

Exact route methods/path variants are proposed; request and response schemas are **Not Yet Defined**.

### 9.5 Company APIs

| Method | Endpoint | Purpose |
|---|---|---|
| POST | `/api/v1/companies` | Create company |
| GET | `/api/v1/companies` | List/search companies |
| GET | `/api/v1/companies/:id` | Get company |
| PATCH | `/api/v1/companies/:id` | Update company |
| PATCH | `/api/v1/companies/:id/status` | Activate/deactivate company |

The route prefix may need to remain `/companies` even if the MongoDB collection is named `rgukt_master_companies`; API naming and collection naming are separate decisions.

### 9.6 Job offering APIs

| Method | Endpoint | Purpose |
|---|---|---|
| POST | `/api/v1/offerings` | Create offering |
| GET | `/api/v1/offerings` | Admin/T&P list and filter |
| GET | `/api/v1/offerings/:id` | Get offering details |
| PATCH | `/api/v1/offerings/:id` | Update offering |
| PATCH | `/api/v1/offerings/:id/status` | Change lifecycle status |
| PATCH | `/api/v1/offerings/:id/archive` | Archive offering; proposed |
| GET | `/api/v1/offerings/eligible` | Get eligible opportunities for authenticated student |

The eligible endpoint must derive the student from the authenticated principal. It must not accept an arbitrary student ID as the authority for eligibility.

### 9.7 Application APIs

| Method | Endpoint | Purpose |
|---|---|---|
| POST | `/api/v1/applications` | Create application tracking record |
| GET | `/api/v1/applications/my` | List current student's applications |
| GET | `/api/v1/applications` | Admin/T&P application list |
| GET | `/api/v1/applications/:id` | Get application detail |
| PATCH | `/api/v1/applications/:id` | Update student tracking details |
| PATCH | `/api/v1/applications/:id/verify` | Admin verification of outcome |
| DELETE | `/api/v1/applications/:id` | Remove tracking record; exact policy Not Yet Defined |

The exact behavior for DELETE, status transitions, interview updates, and verification payload is **Not Yet Defined**.

### 9.8 Bookmark APIs

| Method | Endpoint | Purpose |
|---|---|---|
| POST | `/api/v1/bookmarks` | Add bookmark |
| GET | `/api/v1/bookmarks` | List current student's bookmarks |
| DELETE | `/api/v1/bookmarks/:id` | Remove bookmark |

### 9.9 Import APIs

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/api/v1/imports/templates/:type` | Download import template |
| POST | `/api/v1/imports/preview` | Upload and preview file |
| POST | `/api/v1/imports/confirm` | Confirm import |
| GET | `/api/v1/imports` | Import history |
| GET | `/api/v1/imports/:id` | Import batch detail |
| GET | `/api/v1/imports/:id/errors` | Row-level import errors |

The exact upload field name, allowed file types, size limits, template type values, and request/response shapes are **Not Yet Defined**.

### 9.10 Dashboard APIs

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/api/v1/dashboard/overview` | Overall KPI summary |
| GET | `/api/v1/dashboard/companies` | Company analysis |
| GET | `/api/v1/dashboard/offerings` | Offering analysis |
| GET | `/api/v1/dashboard/eligibility` | Eligibility/year analysis |
| GET | `/api/v1/dashboard/applications` | Application analysis |
| GET | `/api/v1/dashboard/placements` | Verified placement outcomes |
| GET | `/api/v1/dashboard/trends` | Time-based trends |

Exact query filters and metric definitions are **Not Yet Defined**.

### 9.11 Notifications and audit APIs

Potential API areas were discussed, but exact paths and methods were not frozen.

| Module | Endpoint contract |
|---|---|
| Notifications | **Not Yet Defined** |
| Audit logs | **Not Yet Defined** |
| Permission-group management | **Not Yet Defined** |

## 10. Request/response format

A consistent JSON response utility was proposed (`ApiResponse.js`), but the exact envelope was not agreed.

Therefore the following is only a placeholder description, not a frozen response contract:

```json
{
  "success": true,
  "message": "Not Yet Defined",
  "data": {},
  "meta": {}
}
```

Exact error response format, validation error format, pagination metadata, and HTTP status mapping are **Not Yet Defined**. Do not build client code that depends on this example until the contract is approved.

## 11. Validation, authentication, authorization and errors

### 11.1 Validation

Zod was proposed for request validation. Validation should cover:

- Required fields and formats.
- Student ID format.
- Academic values such as CGPA and backlog count.
- Company references.
- Offering deadline and eligibility structure.
- Application status values and ownership.
- Excel file type and row content.

Exact validation ranges and schemas are **Not Yet Defined**.

### 11.2 Authentication

Proposed flow:

1. Frontend submits login identifier and password.
2. Backend finds the user.
3. Backend checks account status.
4. Backend verifies bcrypt password hash.
5. Backend issues an access token and refresh-session mechanism.
6. Protected routes authenticate the request.
7. Logout revokes the refresh session.

Token payload, expiry, cookie/header choice, and refresh-token schema are **Not Yet Defined**.

### 11.3 Authorization

- Admin has full system access.
- T&P members receive access through shared permission groups.
- Students have student-scoped access.
- Students can only read/update their own applications and bookmarks.
- Students cannot change their academic eligibility profile.
- Current permissions should be checked server-side.
- System-level permission administration remains Admin-only.
- Prevent accidental removal of the last active full-access Admin.

### 11.4 Error handling

Proposed middleware includes:

- `auth.middleware.js`
- `permission.middleware.js`
- `validate.middleware.js`
- `error.middleware.js`
- `upload.middleware.js`

`ApiError.js` and `asyncHandler.js` were proposed as shared utilities. Exact error codes and response shape are **Not Yet Defined**.

## 12. Frontend implementation

### 12.1 Generated Admin dashboard prototype

A React/Vite Admin dashboard prototype was generated. It uses:

- React
- Vite
- AG Grid React
- Recharts
- Lucide React

The prototype is currently a visual frontend with mock/local data. It is not integrated with the backend.

### 12.2 Prototype folder structure

```text
job-tracker-admin-screen/
├── index.html
├── package.json
└── src/
    ├── main.jsx
    ├── App.jsx
    └── styles.css
```

### 12.3 Prototype components and behavior

| Component/area | Purpose | Current data/action |
|---|---|---|
| Sidebar | Navigation to dashboard and management areas | Local active-tab state |
| Workspace selector | Shows RGUKT Srikakulam workspace | Static prototype content |
| Topbar | Breadcrumb, search, notification, profile | Search filters local offering rows; notification is visual |
| Page heading | Greeting, page title, actions | Add offering changes active navigation; export is visual only |
| KPI cards | Companies, offerings, applications, verified selections | Static mock values |
| Placement activity chart | Monthly application/opportunity trends | Local mock Recharts data |
| Opportunities by year | Eligibility distribution | Local mock Recharts data |
| Recent offerings | Opportunity list | AG Grid with local mock data |
| Filter button | Table filtering affordance | Not wired to backend; basic global search filters local rows |
| Recent activity | Recent import and company events | Static mock data |
| Upcoming deadlines | Deadline summary | Static mock data |
| Responsive sidebar | Mobile navigation | Local React state |

The displayed counts and company/opportunity rows are sample data, not real institutional data.

### 12.4 Planned Admin pages

| Page | Main UI responsibilities | Backend API area |
|---|---|---|
| Dashboard | KPI cards, charts, activity, deadlines | `/dashboard/*` |
| Job Offerings | Search, filter, create/edit, publish/archive | `/offerings` |
| Companies | Company master CRUD/status | `/companies` |
| Students | Student CRUD, search, import/export | `/students` |
| Team & Permissions | Staff accounts and permission groups | `/users`, permission-group APIs |
| Analytics | Detailed reports | `/dashboard/*` |
| Excel Imports | Templates, upload preview, errors, history | `/imports`, student import APIs |
| Settings | System configuration | Exact API Not Yet Defined |

These are planned screen responsibilities, not completed pages.

### 12.5 Planned Student pages

| Page | Main UI responsibilities | Backend API area |
|---|---|---|
| Login | Student ID and password | `/auth/login` |
| Password change | Change initial/current password | `/auth/change-password` |
| Eligible opportunities | List only eligible published opportunities | `/offerings/eligible` |
| Opportunity detail | Show offering and eligibility details | `/offerings/:id` |
| Bookmarks | List/remove saved opportunities | `/bookmarks` |
| My applications | List student's tracking records | `/applications/my` |
| Application detail | Edit status, date, notes, interview details | `/applications/:id` |
| Student profile | Read academic profile | `/auth/me` and/or student profile API; exact route Not Yet Defined |

### 12.6 Frontend state management

The prototype uses React component state (`useState`) for:

- Active navigation item.
- Global search text.
- Mobile sidebar open/closed state.
- Chart period selection.

A production-wide state-management library has not been selected. React Context, Redux Toolkit, Zustand, or another state solution must not be assumed.

Data-fetching library (native `fetch`, Axios, TanStack Query, etc.), caching, retries, and invalidation strategy are **Not Yet Defined**.

### 12.7 Frontend validation and error handling

Frontend forms should provide user-friendly validation, but backend validation remains authoritative.

The exact form library, schema-sharing approach, toast/notification library, error-boundary strategy, and loading/empty-state standards are **Not Yet Defined**.

## 13. Frontend form-to-database field mapping

The following maps are conceptual because the final form fields and database schema are not frozen.

### 13.1 Student form

| Frontend field | API area | Proposed storage |
|---|---|---|
| Student ID | Student create/update | `students.studentId`; login identifier in `users.loginId` |
| Name | Student/user creation | `users.name` |
| Branch | Student create/update | `students.branch` |
| Admission/batch year | Student create/update | `students.admissionYear` (canonical field name Not Yet Defined) |
| Graduation year | Student create/update | `students.graduationYear` |
| CGPA | Student create/update | `students.CGPA` |
| Active backlogs | Student create/update | `students.activeBacklogs` |
| Account status | Student status API | `students.status` and/or `users.status`; exact ownership of status fields Not Yet Defined |

### 13.2 Company form

| Frontend field | API area | Proposed storage |
|---|---|---|
| Company code | Company create/update | Company master `companyCode` |
| Company name | Company create/update | Company master `companyName` |
| Website | Company create/update | Company master `website` |
| Description | Company create/update | Company master `description` |
| Industry | Company create/update | Company master `industry` |
| Location | Company create/update | Company master `location` |
| Logo | Company create/update | Company master `logo` |
| Status | Company status API | Company master `status` |

### 13.3 Job offering form

| Frontend field | API area | Proposed storage |
|---|---|---|
| Company selection | Offering create/update | `jobOfferings.companyId` |
| Role/title | Offering create/update | `jobOfferings.jobTitle` |
| Description | Offering create/update | `jobOfferings.description` |
| Opportunity type | Offering create/update | `jobOfferings.opportunityType` |
| Application URL | Offering create/update | `jobOfferings.applicationLink` |
| Location | Offering create/update | `jobOfferings.location` |
| Work mode | Offering create/update | `jobOfferings.workMode` |
| CTC | Offering create/update | `jobOfferings.CTC` |
| Stipend | Offering create/update | `jobOfferings.stipend` |
| Deadline | Offering create/update | `jobOfferings.deadline` |
| Academic years | Eligibility editor | `jobOfferings.eligibility.academicYears` |
| Branches | Eligibility editor | `jobOfferings.eligibility.branches` |
| Minimum CGPA | Eligibility editor | `jobOfferings.eligibility.minCGPA` |
| Maximum active backlogs | Eligibility editor | `jobOfferings.eligibility.maxActiveBacklogs` |
| Graduation years | Eligibility editor | `jobOfferings.eligibility.graduationYears` |
| Lifecycle status | Offering status API | `jobOfferings.status` |

### 13.4 Application tracking form

| Frontend field | API area | Proposed storage |
|---|---|---|
| Status | Application create/update | `applications.status` |
| Application date | Application create/update | `applications.applicationDate` |
| Personal notes | Application create/update | `applications.notes` |
| Interview rounds/results | Application create/update | `applications.interviewRounds` |
| Student/offering identity | Derived from authenticated user and route/resource | `applications.studentId`, `applications.offeringId` |
| Admin verification | Admin verification action | `applications.outcomeVerification` |

Students must not submit another student's ID as an authority. The backend derives student ownership from authentication.

## 14. Frontend → API → Backend → Database mapping

This section provides the requested three-layer mapping. Controller and service filenames are not finalized, so logical controller/service names are used rather than invented source filenames.

| Frontend component/functionality | API endpoint | Backend controller/service | Database collection(s) | Fields involved |
|---|---|---|---|---|
| Student/staff login form | `POST /api/v1/auth/login` | AuthController → AuthService | `users`, `permissionGroups`, `refreshTokens` | `loginId`, `email`, `passwordHash`, `role`, `permissionGroupId`, `status`, `mustChangePassword` |
| Current user/profile header | `GET /api/v1/auth/me` | AuthController → AuthService | `users`, `permissionGroups`, optionally `students` | `name`, `role`, `status`, `permissionGroupId`; student academic fields as authorized |
| Password change form | `PATCH /api/v1/auth/change-password` | AuthController → AuthService | `users` | `passwordHash`, `mustChangePassword` |
| Admin user list | `GET /api/v1/users` | UsersController → UsersService | `users`, `permissionGroups` | `loginId`, `email`, `name`, `role`, `permissionGroupId`, `status` |
| T&P permission assignment | `PATCH /api/v1/users/:id/permissions` | UsersController → UsersService | `users`, `permissionGroups`, `auditLogs` | `permissionGroupId`, `permissions`, actor/action/change data |
| Student management grid | `GET /api/v1/students` | StudentsController → StudentsService | `students`, optionally `users` | `studentId`, `branch`, admission year, `graduationYear`, `CGPA`, `activeBacklogs`, `status` |
| Student create/edit form | `POST /api/v1/students`, `PATCH /api/v1/students/:id` | StudentsController → StudentsService | `students`, `users` | Student academic fields and user identity fields |
| Student activation control | `PATCH /api/v1/students/:id/status` | StudentsController → StudentsService | `students`, `users`, `auditLogs` | `status` and audit actor/change data |
| Company management grid/form | `GET/POST /api/v1/companies`, `GET/PATCH /api/v1/companies/:id` | CompaniesController → CompaniesService | Company master collection | `companyCode`, `companyName`, `website`, `description`, `industry`, `location`, `logo`, `status` |
| Company activation control | `PATCH /api/v1/companies/:id/status` | CompaniesController → CompaniesService | Company master, `auditLogs` | `status`, audit fields |
| Offering management grid | `GET /api/v1/offerings` | OfferingsController → OfferingsService | `jobOfferings`, company master | `companyId`, `jobTitle`, `opportunityType`, `deadline`, `status`, eligibility |
| Create offering form | `POST /api/v1/offerings` | OfferingsController → OfferingsService | `jobOfferings`, company master | Offering fields including `companyId`, eligibility, creator |
| Edit offering form | `PATCH /api/v1/offerings/:id` | OfferingsController → OfferingsService | `jobOfferings` | Editable offering fields and `updatedBy` |
| Publish/close/archive controls | `PATCH /api/v1/offerings/:id/status` and proposed archive route | OfferingsController → OfferingsService | `jobOfferings`, `auditLogs` | `status`, updater and audit data |
| Student eligible-opportunities list | `GET /api/v1/offerings/eligible` | OfferingsController → Eligibility/OfferingsService | `users`, `students`, `jobOfferings`, company master | Student academic fields; offering `status`, `deadline`, `eligibility`, `companyId` |
| Bookmark action | `POST /api/v1/bookmarks` | BookmarksController → BookmarksService | `bookmarks`, `students`, `jobOfferings` | `studentId`, `offeringId`, `createdAt` |
| Bookmark list | `GET /api/v1/bookmarks` | BookmarksController → BookmarksService | `bookmarks`, `jobOfferings`, company master | `studentId`, `offeringId`, `createdAt` |
| Remove bookmark | `DELETE /api/v1/bookmarks/:id` | BookmarksController → BookmarksService | `bookmarks` | Bookmark `_id` and ownership reference |
| Track an application | `POST /api/v1/applications` | ApplicationsController → ApplicationsService | `applications`, `students`, `jobOfferings` | `studentId`, `offeringId`, `status`, `applicationDate`, `notes` |
| My applications screen | `GET /api/v1/applications/my` | ApplicationsController → ApplicationsService | `applications`, `jobOfferings`, company master | `studentId`, `offeringId`, `status`, dates, notes, interview details |
| Update application progress | `PATCH /api/v1/applications/:id` | ApplicationsController → ApplicationsService | `applications` | `status`, `applicationDate`, `notes`, `interviewRounds`, `statusUpdatedAt` |
| Admin application dashboard | `GET /api/v1/applications` | ApplicationsController → ApplicationsService | `applications`, `students`, `jobOfferings`, company master | Application fields and related student/offering references |
| Verify student-reported selection | `PATCH /api/v1/applications/:id/verify` | ApplicationsController → OutcomeVerificationService | `applications`, `users`, `auditLogs` | `outcomeVerification` and audit fields |
| Student import upload | `POST /api/v1/students/import/preview` | StudentsImportController → ImportService | `uploadBatches`; reads `students` for duplicates | `fileName`, row counters/errors; Student ID and student import columns |
| Confirm student import | `POST /api/v1/students/import/confirm` | StudentsImportController → StudentImportService | `uploadBatches`, `students`, `users` | Student fields, batch counters; duplicates skipped |
| Offering template download | `GET /api/v1/imports/templates/:type` | ImportsController → TemplateService | Company master may be read to populate valid company choices | Company identity fields; exact template mapping Not Yet Defined |
| Offering import preview | `POST /api/v1/imports/preview` | ImportsController → OfferingImportService | `uploadBatches`, company master, `jobOfferings` for duplicate checks | Offering fields, company reference, row validation data |
| Confirm offering import | `POST /api/v1/imports/confirm` | ImportsController → OfferingImportService | `uploadBatches`, `jobOfferings` | Offering fields, `uploadBatchId`, created/skipped/error counts |
| Import history page | `GET /api/v1/imports` | ImportsController → ImportService | `uploadBatches`, `users` | `fileName`, `uploadedBy`, row counters, `status`, timestamps |
| Import detail/errors | `GET /api/v1/imports/:id`, `GET /api/v1/imports/:id/errors` | ImportsController → ImportService | `uploadBatches` and row-error storage Not Yet Defined | Batch summary and row-level errors |
| Dashboard KPI cards | `GET /api/v1/dashboard/overview` | DashboardController → DashboardService | Company master, `students`, `jobOfferings`, `applications` | Counts and statuses; exact aggregation definitions Not Yet Defined |
| Placement trend chart | `GET /api/v1/dashboard/trends` | DashboardController → DashboardService | `jobOfferings`, `applications` | Dates/statuses; exact aggregation Not Yet Defined |
| Year-wise eligibility chart | `GET /api/v1/dashboard/eligibility` | DashboardController → DashboardService | `students`, `jobOfferings` | Academic year, branches, eligibility criteria |
| Company/opportunity analysis | `GET /api/v1/dashboard/companies`, `/api/v1/dashboard/offerings` | DashboardController → DashboardService | Company master, `jobOfferings`, `applications` | Company reference, opportunity type/status, application counts |
| Verified placement reports | `GET /api/v1/dashboard/placements` | DashboardController → DashboardService | `applications`, `students`, `jobOfferings` | `outcomeVerification`; exact fields Not Yet Defined |
| Notification centre | Endpoint Not Yet Defined | NotificationsController/Service (proposed) | `notifications`, `users` | `userId`, `title`, `message`, `type`, `referenceId`, `isRead`, `createdAt` |
| Audit history screen | Endpoint Not Yet Defined | AuditLogsController/Service (proposed) | `auditLogs`, `users` | `userId`, `action`, `module`, `recordId`, `changes`, `ipAddress`, `createdAt` |

## 15. End-to-end data flow examples

### 15.1 Create a company

1. Admin fills the company form.
2. Frontend validates basic input.
3. Frontend calls `POST /api/v1/companies`.
4. Auth middleware verifies the user.
5. Permission middleware verifies company-management access.
6. Validation middleware checks the payload.
7. CompaniesController calls CompaniesService.
8. Service checks business constraints and creates a company document.
9. Mongoose persists it in the final company master collection (name still unresolved).
10. API returns the created company using the response contract once finalized.

### 15.2 Create and publish an offering

1. Frontend loads active companies for the company selector.
2. Admin chooses a company and enters role, opportunity type, deadline, and eligibility.
3. Frontend sends `POST /api/v1/offerings`.
4. Backend verifies the company exists.
5. Backend validates offering and eligibility data.
6. Service saves `jobOfferings` with a company reference.
7. Admin publishes the offering through the status endpoint.
8. Student eligible-opportunities query filters published opportunities and evaluates student academic fields.

### 15.3 Student views eligible offerings

1. Student signs in.
2. Frontend calls `GET /api/v1/offerings/eligible`.
3. Auth middleware identifies the user.
4. Service resolves the linked student profile.
5. Service loads active/published offerings.
6. Eligibility logic compares academic year, branch, CGPA, backlog count, and graduation year.
7. Backend returns only eligible opportunities.
8. Frontend renders the list.

Never use a browser-provided student ID as the authority for this query.

### 15.4 Student tracks an application

1. Student opens an eligible opportunity.
2. Student creates or updates tracking details.
3. Backend identifies the student from authentication.
4. Backend verifies the offering and eligibility/business rules.
5. Backend checks for an existing `(studentId, offeringId)` record.
6. Service creates or updates the application record.
7. Student later updates status, date, notes, and interview rounds.
8. Admin dashboards aggregate the stored application records.
9. A student-reported `Selected` status remains distinct from verified placement.

### 15.5 Student bulk import

1. Admin uploads an Excel file.
2. Backend parses rows and validates the student-specific template.
3. Backend checks Student IDs against existing records.
4. Existing students are counted as skipped.
5. New valid students are created.
6. Invalid rows are returned with row-level errors.
7. Batch totals are saved in `uploadBatches`.
8. Admin sees created/skipped/invalid/failed counts.

### 15.6 Job-offering bulk import

1. Admin downloads the offering template.
2. The company column is based on company master entries.
3. Admin uploads the completed workbook.
4. Backend validates company references and offering fields.
5. Backend detects duplicates using a key that must be finalized.
6. Frontend shows preview and row-level validation results.
7. Admin confirms.
8. Backend creates valid offering records and links them to the import batch.
9. Re-upload must not silently overwrite existing offerings.

## 16. Implementation sequence

The earlier proposed implementation order was:

1. Initialize backend project and database connection.
2. Implement authentication and authorization.
3. Implement users and permission groups.
4. Implement student profiles and student import.
5. Implement company master.
6. Implement job offerings and eligibility.
7. Implement offering imports.
8. Implement applications and bookmarks.
9. Implement notifications and audit logs.
10. Implement dashboards and reports.
11. Connect the React frontend to the finalized APIs.
12. Add integration tests and deployment configuration.

Before coding database models, first resolve the outstanding schema decisions and freeze the data dictionary.

## 17. Not Yet Defined checklist

The following must remain explicitly unresolved until the project owner decides:

- Exact company collection name: `rgukt_master_companies` or `companies`.
- Exact schema for all 11 proposed collections.
- Exact Mongoose types and nested object definitions.
- Required, optional, nullable, default, and enum rules for each field.
- Exact reference field types and population behavior.
- Exact unique and query indexes beyond the two proposed compound indexes.
- Refresh-token fields and lifecycle.
- Status-history storage.
- Row-level import-error storage.
- Offering duplicate-detection rule.
- Offering delete/archive policy.
- Academic-calendar data model and year calculation.
- Initial password distribution method.
- Permission names and group-to-permission matrix.
- Exact endpoint request and response JSON.
- Error response envelope and status-code conventions.
- Pagination and filtering contract.
- Frontend routing and production state-management/data-fetching libraries.
- Complete student and admin screen specifications.
- Notification triggers and delivery channels.
- Verified placement workflow.
- Deployment, backups, CI/CD, testing, and observability.

## 18. Final implementation rule

Treat this document as an implementation map, not as an approved schema migration.

Do not create database models by guessing types from field names. Do not create SQL tables for a MongoDB/Mongoose design. Do not silently rename the company collection. Do not claim that a proposed endpoint or frontend screen is implemented until code exists and has been tested.

The next technical milestone should be a schema-freeze document containing the exact approved collection names, field names, Mongoose types, required/nullable/default rules, enums, references, and indexes. Only after that should the backend models and API contracts be treated as final.
