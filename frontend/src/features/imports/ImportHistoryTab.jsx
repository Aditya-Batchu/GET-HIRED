import { useCallback, useEffect, useMemo, useState } from 'react';
import { RefreshCw } from 'lucide-react';
import { DataTable } from '../../components/common/DataTable';
import { fetchImportHistory } from '../../services/importsApi';
import { buildHistoryColumns } from './importColumns';
import { UploadBatchErrorsModal } from './UploadBatchErrorsModal';

export function ImportHistoryTab({ refreshToken, onInspectBatch }) {
  const [batches, setBatches] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [errorModalBatch, setErrorModalBatch] = useState(null);

  const loadHistory = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const response = await fetchImportHistory({ limit: 50 });
      setBatches(response.data || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadHistory();
  }, [loadHistory, refreshToken]);

  const columnDefs = useMemo(
    () =>
      buildHistoryColumns({
        onViewErrors: setErrorModalBatch,
        onViewBatch: onInspectBatch,
      }),
    [onInspectBatch]
  );

  return (
    <>
      {error && (
        <div className="alert danger">
          <span>{error}</span>
        </div>
      )}

      <DataTable
        rowData={batches}
        columnDefs={columnDefs}
        loading={loading}
        height={480}
        emptyMessage="No imports yet"
        emptySubtext="Upload your first filled Excel template to see batch history here."
        toolbarRight={
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={loadHistory}
            disabled={loading}
          >
            <RefreshCw size={14} className={loading ? 'spin' : ''} />
            Refresh
          </button>
        }
      />

      <UploadBatchErrorsModal
        batch={errorModalBatch}
        onClose={() => setErrorModalBatch(null)}
      />
    </>
  );
}
