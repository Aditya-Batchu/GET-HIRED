# Job Tracker — Change Log

A simple list of features and changes added to the application, newest first.

> **How to update:** Add the date at the top (`YYYY-MM-DD`) and list each change in plain, simple words.

---

## 2026-12-27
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
