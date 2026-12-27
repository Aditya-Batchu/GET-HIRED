const STATUS_MAP = {
  ACTIVE: { label: 'Active', variant: 'success' },
  INACTIVE: { label: 'Inactive', variant: 'neutral' },

  DRAFT: { label: 'Draft', variant: 'neutral' },
  PUBLISHED: { label: 'Published', variant: 'success' },
  CLOSED: { label: 'Closed', variant: 'warning' },
  EXPIRED: { label: 'Expired', variant: 'danger' },
  CANCELLED: { label: 'Cancelled', variant: 'danger' },
  ARCHIVED: { label: 'Archived', variant: 'neutral' },

  MATCHED_EXISTING: { label: 'Listed (Matched)', variant: 'teal' },
  NEW_COMPANY: { label: 'New Company', variant: 'warning' },
  DUPLICATE_OFFERING: { label: 'Duplicate (Skip)', variant: 'neutral' },
  INVALID: { label: 'Invalid', variant: 'danger' },

  PREVIEWED: { label: 'Previewed', variant: 'info' },
  CONFIRMED: { label: 'Confirmed', variant: 'success' },
  PARTIAL: { label: 'Partial', variant: 'warning' },
  FAILED: { label: 'Failed', variant: 'danger' },

  LISTED_PORTAL: { label: 'Col A: Portal', variant: 'teal' },
  MANUAL_UNLISTED: { label: 'Col B: Manual', variant: 'warning' },
  MANUAL_FORM: { label: 'Manual Form', variant: 'info' },
  EXCEL_IMPORT: { label: 'Excel Import', variant: 'info' },
  MANUAL: { label: 'Manual', variant: 'neutral' },
  NONE: { label: 'Missing', variant: 'danger' },
};

export function StatusBadge({ value, labelOverride }) {
  const entry = STATUS_MAP[value] || { label: value || '—', variant: 'neutral' };
  return <span className={`badge badge-${entry.variant}`}>{labelOverride || entry.label}</span>;
}
