import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate, useOutletContext } from 'react-router-dom';
import { Building2, CheckCircle2, FileSpreadsheet, Plus, PowerOff, RefreshCw } from 'lucide-react';
import { ConfirmDialog } from '../../components/common/ConfirmDialog';
import { DataTable } from '../../components/common/DataTable';
import { PageHeader } from '../../components/common/PageHeader';
import { StatCard } from '../../components/common/StatCard';
import { useDebounce } from '../../hooks/useDebounce';
import {
  createCompany,
  fetchCompanies,
  updateCompany,
  updateCompanyStatus,
} from '../../services/companiesApi';
import { buildCompanyColumns } from './companyColumns';
import { CompanyFormModal } from './CompanyFormModal';

export function CompaniesPage() {
  const { toast } = useOutletContext();
  const navigate = useNavigate();

  const [companies, setCompanies] = useState([]);
  const [stats, setStats] = useState({ total: 0, active: 0, inactive: 0 });
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [searchText, setSearchText] = useState('');
  const debouncedSearch = useDebounce(searchText, 250);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingCompany, setEditingCompany] = useState(null);
  const [saving, setSaving] = useState(false);

  const [statusTarget, setStatusTarget] = useState(null);
  const [statusSaving, setStatusSaving] = useState(false);

  const loadCompanies = useCallback(async () => {
    setLoading(true);
    setLoadError('');
    try {
      const response = await fetchCompanies({
        status: statusFilter,
        search: debouncedSearch || undefined,
        limit: 200,
      });
      setCompanies(response.data?.items || []);
      setStats(response.data?.stats || { total: 0, active: 0, inactive: 0 });
    } catch (error) {
      setLoadError(error.message);
      setCompanies([]);
    } finally {
      setLoading(false);
    }
  }, [statusFilter, debouncedSearch]);

  useEffect(() => {
    loadCompanies();
  }, [loadCompanies]);

  const handleOpenCreate = () => {
    setEditingCompany(null);
    setModalOpen(true);
  };

  const handleOpenEdit = useCallback((company) => {
    setEditingCompany(company);
    setModalOpen(true);
  }, []);

  const handleSubmitCompany = async (payload) => {
    setSaving(true);
    try {
      if (editingCompany?._id) {
        await updateCompany(editingCompany._id, payload);
        toast(`Updated "${payload.companyName}".`, 'success');
      } else {
        await createCompany(payload);
        toast(`Added "${payload.companyName}" to company master.`, 'success');
      }
      setModalOpen(false);
      await loadCompanies();
    } catch (error) {
      toast(error.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmStatusToggle = async () => {
    if (!statusTarget) return;
    const nextStatus = statusTarget.status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE';
    setStatusSaving(true);
    try {
      await updateCompanyStatus(statusTarget._id, nextStatus);
      toast(`"${statusTarget.companyName}" marked as ${nextStatus}.`, 'success');
      setStatusTarget(null);
      await loadCompanies();
    } catch (error) {
      toast(error.message, 'error');
    } finally {
      setStatusSaving(false);
    }
  };

  const columnDefs = useMemo(
    () =>
      buildCompanyColumns({
        onEdit: handleOpenEdit,
        onToggleStatus: setStatusTarget,
      }),
    [handleOpenEdit]
  );

  return (
    <>
      <PageHeader
        title="Companies Master"
        subtitle="Manage reusable company records first — active companies automatically appear in the Excel upload dropdown (Column A)."
        actions={
          <>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => navigate('/admin/imports')}
            >
              <FileSpreadsheet size={16} />
              Upload Company Data
            </button>
            <button type="button" className="btn btn-primary" onClick={handleOpenCreate}>
              <Plus size={16} />
              Add Company
            </button>
          </>
        }
      />

      <div className="stats-grid">
        <StatCard label="Total Companies" value={stats.total} icon={Building2} tone="primary" />
        <StatCard
          label="Active (In Dropdown)"
          value={stats.active}
          hint="Available in Excel Column A"
          icon={CheckCircle2}
          tone="emerald"
        />
        <StatCard
          label="Inactive"
          value={stats.inactive}
          hint="History preserved safely"
          icon={PowerOff}
          tone="slate"
        />
      </div>

      {loadError && (
        <div className="alert danger">
          <span>
            <strong>Failed to load companies:</strong> {loadError}
          </span>
        </div>
      )}

      <DataTable
        rowData={companies}
        columnDefs={columnDefs}
        loading={loading}
        showSearch
        quickFilterText={searchText}
        onQuickFilterChange={setSearchText}
        searchPlaceholder="Search code, name, industry, location..."
        showExportCsv
        exportFileName="rgukt_companies_master.csv"
        emptyMessage="No companies registered yet"
        emptySubtext="Click 'Add Company' above, or upload unlisted companies via Column B on the Upload page."
        toolbarLeft={
          <div className="filter-pills">
            {['ALL', 'ACTIVE', 'INACTIVE'].map((status) => (
              <button
                key={status}
                type="button"
                className={`pill-btn ${statusFilter === status ? 'active' : ''}`}
                onClick={() => setStatusFilter(status)}
              >
                {status === 'ALL' ? 'All' : status === 'ACTIVE' ? 'Active' : 'Inactive'}
              </button>
            ))}
          </div>
        }
        toolbarRight={
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={loadCompanies}
            disabled={loading}
          >
            <RefreshCw size={14} className={loading ? 'spin' : ''} />
            Refresh
          </button>
        }
      />

      <CompanyFormModal
        open={modalOpen}
        initialData={editingCompany}
        saving={saving}
        onSubmit={handleSubmitCompany}
        onClose={() => setModalOpen(false)}
      />

      <ConfirmDialog
        open={Boolean(statusTarget)}
        title={
          statusTarget?.status === 'ACTIVE' ? 'Deactivate Company?' : 'Reactivate Company?'
        }
        message={
          statusTarget?.status === 'ACTIVE'
            ? `"${statusTarget?.companyName}" will be hidden from the new Excel upload dropdown. All existing offerings and history remain preserved.`
            : `"${statusTarget?.companyName}" will become active and reappear in the Excel upload dropdown.`
        }
        confirmLabel={statusTarget?.status === 'ACTIVE' ? 'Deactivate' : 'Activate'}
        variant={statusTarget?.status === 'ACTIVE' ? 'danger' : 'primary'}
        loading={statusSaving}
        onConfirm={handleConfirmStatusToggle}
        onClose={() => setStatusTarget(null)}
      />
    </>
  );
}
