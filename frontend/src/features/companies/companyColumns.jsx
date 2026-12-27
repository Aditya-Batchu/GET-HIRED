import { ExternalLink, Pencil, Power } from 'lucide-react';
import { StatusBadge } from '../../components/common/StatusBadge';

export function buildCompanyColumns({ onEdit, onToggleStatus }) {
  return [
    {
      field: 'companyCode',
      headerName: 'Code',
      minWidth: 115,
      maxWidth: 145,
      cellStyle: { fontWeight: 600, color: '#0f172a' },
    },
    {
      field: 'companyName',
      headerName: 'Company Name',
      minWidth: 210,
      flex: 1.5,
      cellStyle: { fontWeight: 600 },
    },
    {
      field: 'industry',
      headerName: 'Industry',
      minWidth: 140,
      valueFormatter: ({ value }) => value || '—',
    },
    {
      field: 'location',
      headerName: 'Location',
      minWidth: 140,
      valueFormatter: ({ value }) => value || '—',
    },
    {
      field: 'website',
      headerName: 'Website',
      minWidth: 160,
      cellRenderer: ({ value }) => {
        if (!value) return '—';
        const href = value.startsWith('http') ? value : `https://${value}`;
        return (
          <a
            href={href}
            target="_blank"
            rel="noopener noreferrer"
            style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}
          >
            Visit
            <ExternalLink size={12} />
          </a>
        );
      },
    },
    {
      field: 'source',
      headerName: 'Added Via',
      minWidth: 130,
      maxWidth: 150,
      cellRenderer: ({ value }) => <StatusBadge value={value || 'MANUAL'} />,
    },
    {
      field: 'status',
      headerName: 'Status',
      minWidth: 115,
      maxWidth: 130,
      cellRenderer: ({ value }) => <StatusBadge value={value} />,
    },
    {
      headerName: 'Actions',
      sortable: false,
      filter: false,
      resizable: false,
      minWidth: 130,
      maxWidth: 140,
      cellRenderer: ({ data }) => {
        if (!data) return null;
        const isActive = data.status === 'ACTIVE';
        return (
          <div style={{ display: 'flex', alignItems: 'center', gap: 4, height: '100%' }}>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              title="Edit company"
              onClick={() => onEdit(data)}
            >
              <Pencil size={15} />
            </button>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              title={isActive ? 'Deactivate company' : 'Activate company'}
              onClick={() => onToggleStatus(data)}
              style={{ color: isActive ? '#be123c' : '#047857' }}
            >
              <Power size={15} />
            </button>
          </div>
        );
      },
    },
  ];
}
