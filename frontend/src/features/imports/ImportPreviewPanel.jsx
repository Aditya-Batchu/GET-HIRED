import { useMemo, useState } from 'react';
import {
  AlertCircle,
  Building2,
  CheckCircle2,
  FileCheck2,
  SkipForward,
  Sparkles,
} from 'lucide-react';
import { DataTable } from '../../components/common/DataTable';
import { StatCard } from '../../components/common/StatCard';
import { StatusBadge } from '../../components/common/StatusBadge';
import { buildPreviewColumns } from './importColumns';

export function ImportPreviewPanel({
  batch,
  confirming = false,
  onConfirm,
  onReset,
}) {
  const [filter, setFilter] = useState('ALL');
  const [search, setSearch] = useState('');

  const rows = useMemo(() => batch?.previewRows || [], [batch]);

  const filteredRows = useMemo(() => {
    if (filter === 'ALL') return rows;
    return rows.filter((row) => row.resolutionStatus === filter);
  }, [rows, filter]);

  const columnDefs = useMemo(() => buildPreviewColumns(), []);

  const canConfirm = batch?.status === 'PREVIEWED' && (batch?.validRows || 0) > 0;
  const isConfirmed = batch?.status === 'CONFIRMED' || batch?.status === 'PARTIAL';

  const getRowClass = (params) => {
    const status = params?.data?.resolutionStatus;
    if (status === 'INVALID') return 'row-invalid';
    if (status === 'NEW_COMPANY') return 'row-new-company';
    if (status === 'DUPLICATE_OFFERING') return 'row-duplicate';
    return undefined;
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div className={`alert ${isConfirmed ? 'success' : canConfirm ? 'info' : 'warning'}`}>
        <div style={{ flex: 1 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            <strong>Preview Batch: {batch.fileName}</strong>
            <StatusBadge value={batch.status} />
          </div>
          <div style={{ marginTop: 4 }}>
            {isConfirmed
              ? `Import complete! Created ${batch.createdCount} offering(s) and ${batch.newCompaniesCreatedCount} new company record(s); skipped ${batch.skippedCount} duplicate(s).`
              : canConfirm
              ? `Review the rows below. ${batch.validRows} valid row(s) are ready to import (${batch.newCompaniesDetectedCount} new unlisted company/companies will be added to rgukt_master_companies).`
              : 'No valid rows can be imported from this file. Fix the highlighted errors and re-upload.'}
          </div>
        </div>

        <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
          <button type="button" className="btn btn-secondary btn-sm" onClick={onReset}>
            Upload Another File
          </button>
          {batch.status === 'PREVIEWED' && (
            <button
              type="button"
              className="btn btn-teal btn-sm"
              disabled={!canConfirm || confirming}
              onClick={onConfirm}
            >
              <FileCheck2 size={15} />
              {confirming ? 'Importing...' : `Confirm Import (${batch.validRows} valid)`}
            </button>
          )}
        </div>
      </div>

      <div className="stats-grid">
        <StatCard label="Total Rows" value={batch.totalRows} icon={FileCheck2} tone="primary" />
        <StatCard
          label="Matched Listed (Col A)"
          value={batch.matchedExistingCount}
          icon={Building2}
          tone="teal"
        />
        <StatCard
          label="New Companies (Col B)"
          value={batch.newCompaniesDetectedCount}
          hint={isConfirmed ? `${batch.newCompaniesCreatedCount} created` : 'Auto-added on confirm'}
          icon={Sparkles}
          tone="amber"
        />
        <StatCard
          label="Duplicates (Skipped)"
          value={batch.skippedCount}
          icon={SkipForward}
          tone="slate"
        />
        <StatCard label="Invalid Rows" value={batch.invalidRows} icon={AlertCircle} tone="rose" />
        {isConfirmed && (
          <StatCard
            label="Offerings Created"
            value={batch.createdCount}
            icon={CheckCircle2}
            tone="emerald"
          />
        )}
      </div>

      <DataTable
        rowData={filteredRows}
        columnDefs={columnDefs}
        showSearch
        quickFilterText={search}
        onQuickFilterChange={setSearch}
        searchPlaceholder="Search preview rows..."
        showExportCsv
        exportFileName={`preview_${batch.fileName}.csv`}
        height={460}
        getRowClass={getRowClass}
        emptyMessage="No rows match this filter"
        toolbarLeft={
          <div className="filter-pills">
            {[
              { key: 'ALL', label: `All (${rows.length})` },
              { key: 'MATCHED_EXISTING', label: 'Matched Listed' },
              { key: 'NEW_COMPANY', label: 'New (Manual)' },
              { key: 'DUPLICATE_OFFERING', label: 'Duplicates' },
              { key: 'INVALID', label: 'Invalid' },
            ].map((item) => (
              <button
                key={item.key}
                type="button"
                className={`pill-btn ${filter === item.key ? 'active' : ''}`}
                onClick={() => setFilter(item.key)}
              >
                {item.label}
              </button>
            ))}
          </div>
        }
      />
    </div>
  );
}
