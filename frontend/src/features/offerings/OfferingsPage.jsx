import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate, useOutletContext } from 'react-router-dom';
import { FileSpreadsheet, RefreshCw } from 'lucide-react';
import { DataTable } from '../../components/common/DataTable';
import { PageHeader } from '../../components/common/PageHeader';
import { StatusBadge } from '../../components/common/StatusBadge';
import { fetchOfferings, updateOfferingStatus } from '../../services/offeringsApi';

export function OfferingsPage() {
  const { toast } = useOutletContext();
  const navigate = useNavigate();

  const [offerings, setOfferings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [error, setError] = useState('');

  const loadOfferings = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const response = await fetchOfferings({ limit: 200 });
      setOfferings(response.data || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadOfferings();
  }, [loadOfferings]);

  const handleStatusChange = useCallback(
    async (offering, nextStatus) => {
      try {
        await updateOfferingStatus(offering._id, nextStatus);
        toast(`"${offering.jobTitle}" updated to ${nextStatus}.`, 'success');
        await loadOfferings();
      } catch (err) {
        toast(err.message, 'error');
      }
    },
    [loadOfferings, toast]
  );

  const columnDefs = useMemo(
    () => [
      {
        headerName: 'Company',
        minWidth: 190,
        valueGetter: ({ data }) =>
          data?.companyId?.companyName
            ? `${data.companyId.companyCode} — ${data.companyId.companyName}`
            : '—',
        cellStyle: { fontWeight: 600 },
      },
      { field: 'jobTitle', headerName: 'Job Title / Role', minWidth: 190 },
      { field: 'opportunityType', headerName: 'Type', minWidth: 130 },
      { field: 'workMode', headerName: 'Mode', minWidth: 105 },
      {
        field: 'location',
        headerName: 'Location',
        minWidth: 130,
        valueFormatter: ({ value }) => value || '—',
      },
      {
        headerName: 'CTC / Stipend',
        minWidth: 135,
        valueGetter: ({ data }) => data?.CTC || data?.stipend || '—',
      },
      {
        field: 'deadline',
        headerName: 'Deadline',
        minWidth: 120,
        valueFormatter: ({ value }) => (value ? new Date(value).toISOString().slice(0, 10) : '—'),
      },
      {
        field: 'companySourceColumn',
        headerName: 'Source',
        minWidth: 130,
        cellRenderer: ({ value }) => <StatusBadge value={value} />,
      },
      {
        field: 'status',
        headerName: 'Status',
        minWidth: 115,
        cellRenderer: ({ value }) => <StatusBadge value={value} />,
      },
      {
        headerName: 'Action',
        sortable: false,
        filter: false,
        minWidth: 130,
        cellRenderer: ({ data }) => {
          if (!data) return null;
          const next = data.status === 'PUBLISHED' ? 'CLOSED' : 'PUBLISHED';
          return (
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => handleStatusChange(data, next)}
            >
              {data.status === 'PUBLISHED' ? 'Close' : 'Publish'}
            </button>
          );
        },
      },
    ],
    [handleStatusChange]
  );

  return (
    <>
      <PageHeader
        title="Job Offerings"
        subtitle="View company-linked job and internship offerings created through the two-column Excel upload."
        actions={
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => navigate('/admin/imports')}
          >
            <FileSpreadsheet size={16} />
            Import Offerings
          </button>
        }
      />

      {error && (
        <div className="alert danger">
          <span>{error}</span>
        </div>
      )}

      <DataTable
        rowData={offerings}
        columnDefs={columnDefs}
        loading={loading}
        showSearch
        quickFilterText={search}
        onQuickFilterChange={setSearch}
        searchPlaceholder="Search offerings..."
        showExportCsv
        exportFileName="rgukt_job_offerings.csv"
        emptyMessage="No job offerings uploaded yet"
        emptySubtext="Use Company Data Upload to download the template and import offerings."
        toolbarRight={
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={loadOfferings}
            disabled={loading}
          >
            <RefreshCw size={14} className={loading ? 'spin' : ''} />
            Refresh
          </button>
        }
      />
    </>
  );
}
