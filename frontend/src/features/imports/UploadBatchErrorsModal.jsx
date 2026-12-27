import { useEffect, useMemo, useState } from 'react';
import { DataTable } from '../../components/common/DataTable';
import { Modal } from '../../components/common/Modal';
import { fetchImportBatchErrors } from '../../services/importsApi';
import { buildErrorColumns } from './importColumns';

export function UploadBatchErrorsModal({ batch, onClose }) {
  const [errors, setErrors] = useState([]);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState('');

  useEffect(() => {
    if (!batch?._id) return;
    let active = true;
    setLoading(true);
    setLoadError('');

    fetchImportBatchErrors(batch._id)
      .then((data) => {
        if (active) setErrors(data?.errors || []);
      })
      .catch((err) => {
        if (active) setLoadError(err.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [batch]);

  const columnDefs = useMemo(() => buildErrorColumns(), []);

  return (
    <Modal
      open={Boolean(batch)}
      title={`Row Errors & Warnings — ${batch?.fileName || ''}`}
      onClose={onClose}
      size="lg"
      footer={
        <button type="button" className="btn btn-secondary" onClick={onClose}>
          Close
        </button>
      }
    >
      {loadError && (
        <div className="alert danger" style={{ marginBottom: 12 }}>
          <span>{loadError}</span>
        </div>
      )}

      <DataTable
        rowData={errors}
        columnDefs={columnDefs}
        loading={loading}
        height={380}
        showExportCsv
        exportFileName={`errors_${batch?.fileName || 'batch'}.csv`}
        emptyMessage="No row-level errors recorded"
        emptySubtext="All rows in this batch passed validation."
      />
    </Modal>
  );
}
