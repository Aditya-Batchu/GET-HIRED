import { AlertTriangle, Eye } from 'lucide-react';
import { StatusBadge } from '../../components/common/StatusBadge';

export function buildPreviewColumns() {
  return [
    {
      field: 'rowNumber',
      headerName: 'Row',
      minWidth: 72,
      maxWidth: 85,
      pinned: 'left',
      cellStyle: { fontWeight: 600 },
    },
    {
      field: 'resolutionStatus',
      headerName: 'Validation Status',
      minWidth: 165,
      maxWidth: 185,
      pinned: 'left',
      cellRenderer: ({ value }) => <StatusBadge value={value} />,
    },
    {
      field: 'companySource',
      headerName: 'Source Column',
      minWidth: 135,
      maxWidth: 150,
      cellRenderer: ({ value }) => <StatusBadge value={value} />,
    },
    {
      field: 'listedCompanyInput',
      headerName: 'Col A: Listed Company',
      minWidth: 190,
      valueFormatter: ({ value }) => value || '—',
    },
    {
      field: 'manualCompanyInput',
      headerName: 'Col B: Manual Name',
      minWidth: 180,
      valueFormatter: ({ value }) => value || '—',
    },
    {
      field: 'resolvedCompanyName',
      headerName: 'Resolved Company',
      minWidth: 180,
      valueFormatter: ({ data }) => {
        if (!data?.resolvedCompanyName) return '—';
        return data.resolvedCompanyCode
          ? `${data.resolvedCompanyCode} — ${data.resolvedCompanyName}`
          : `${data.resolvedCompanyName} (New)`;
      },
      cellStyle: { fontWeight: 600 },
    },
    {
      headerName: 'Job Title / Role',
      minWidth: 180,
      valueGetter: ({ data }) => data?.payload?.jobTitle || '—',
    },
    {
      headerName: 'Type',
      minWidth: 125,
      valueGetter: ({ data }) => data?.payload?.opportunityType || '—',
    },
    {
      headerName: 'Deadline',
      minWidth: 120,
      valueGetter: ({ data }) => data?.payload?.deadlineDisplay || '—',
    },
    {
      headerName: 'Errors / Notes',
      minWidth: 260,
      flex: 1.6,
      valueGetter: ({ data }) => {
        if (data?.errors?.length) return data.errors.join(' | ');
        if (data?.payload?.warning) return data.payload.warning;
        return 'Ready to import';
      },
      cellStyle: ({ data }) => {
        if (data?.errors?.length) return { color: '#be123c', fontWeight: 500 };
        if (data?.payload?.warning) return { color: '#b45309', fontWeight: 500 };
        return { color: '#047857' };
      },
    },
  ];
}

export function buildHistoryColumns({ onViewErrors, onViewBatch }) {
  return [
    {
      field: 'fileName',
      headerName: 'File Name',
      minWidth: 220,
      flex: 1.5,
      cellStyle: { fontWeight: 600 },
    },
    {
      field: 'status',
      headerName: 'Status',
      minWidth: 125,
      maxWidth: 140,
      cellRenderer: ({ value }) => <StatusBadge value={value} />,
    },
    {
      field: 'totalRows',
      headerName: 'Total',
      minWidth: 85,
      maxWidth: 95,
    },
    {
      field: 'validRows',
      headerName: 'Valid',
      minWidth: 85,
      maxWidth: 95,
    },
    {
      field: 'newCompaniesCreatedCount',
      headerName: 'New Co.',
      minWidth: 95,
      maxWidth: 105,
    },
    {
      field: 'createdCount',
      headerName: 'Created',
      minWidth: 95,
      maxWidth: 105,
    },
    {
      field: 'skippedCount',
      headerName: 'Skipped',
      minWidth: 95,
      maxWidth: 105,
    },
    {
      field: 'invalidRows',
      headerName: 'Invalid',
      minWidth: 95,
      maxWidth: 105,
      cellStyle: ({ value }) => (value > 0 ? { color: '#be123c', fontWeight: 600 } : undefined),
    },
    {
      field: 'createdAt',
      headerName: 'Uploaded At',
      minWidth: 165,
      valueFormatter: ({ value }) => (value ? new Date(value).toLocaleString() : '—'),
    },
    {
      headerName: 'Actions',
      sortable: false,
      filter: false,
      minWidth: 135,
      maxWidth: 150,
      cellRenderer: ({ data }) => {
        if (!data) return null;
        return (
          <div style={{ display: 'flex', alignItems: 'center', gap: 4, height: '100%' }}>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              title="Inspect batch preview"
              onClick={() => onViewBatch(data)}
            >
              <Eye size={15} />
            </button>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              title="View row errors"
              onClick={() => onViewErrors(data)}
              disabled={!(data.errorCount > 0 || data.invalidRows > 0 || data.skippedCount > 0)}
              style={{ color: data.invalidRows > 0 ? '#be123c' : undefined }}
            >
              <AlertTriangle size={15} />
            </button>
          </div>
        );
      },
    },
  ];
}

export function buildErrorColumns() {
  return [
    { field: 'rowNumber', headerName: 'Excel Row', minWidth: 100, maxWidth: 115 },
    { field: 'column', headerName: 'Column / Rule', minWidth: 180 },
    {
      field: 'value',
      headerName: 'Rejected Value',
      minWidth: 170,
      valueFormatter: ({ value }) => value || '—',
    },
    { field: 'message', headerName: 'Error / Skip Reason', minWidth: 320, flex: 2 },
  ];
}
