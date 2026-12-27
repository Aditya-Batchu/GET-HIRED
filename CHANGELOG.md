# Job Tracker — Change Log

A simple list of features and changes added to the application, newest first.

> **How to update:** Add the date at the top (`YYYY-MM-DD`) and list each change in plain, simple words.

---

## 2026-12-27
- Removed all implemented backend and frontend code (DB connection, constants, models, controllers, routes, services, UI pages) while keeping the complete folder structure and minimal starter files.
- Added synced multi-phase task guides in `backend/tasks/task-one.md` and `frontend/tasks/task-one.md` covering environment/DB connection, constants & error handling, Companies Master, Excel company upload, and Job Offerings.
- Simplified backend initial setup and folder structure to match the CMS project (`config/`, `models/`, `controllers/`, `routes/`, `server.js`, and `MONGO_URI` in `.env`) without changing any app features or API routes.
- Added `.env` to `frontend/.gitignore` so environment files are not committed by mistake.
- Added this `CHANGELOG.md` file to track all updates and features in simple words.

## 2026-12-26
- Set up the basic project structure with separate `backend` and `frontend` folders and a health check API.
- Added the Admin layout with a sidebar showing current pages and upcoming sections (`Students`, `Team & Permissions`, `Analytics`, `Settings`).
- Implemented **Companies Master** (admin): view, search, filter by status, add, edit, and activate/deactivate companies.
- Implemented **Admin Upload for Companies** (Excel import):
  - Download an Excel template that includes a dropdown of existing companies plus a column to enter new ones.
  - Upload the Excel file and preview the rows with validation before saving.
  - Confirm import to save job offerings and automatically add new companies.
  - View past upload history and inspect row-level errors for any upload batch.
- Implemented **Job Offerings** view (admin): view, search, export as CSV, and publish or close uploaded job/internship offerings.
