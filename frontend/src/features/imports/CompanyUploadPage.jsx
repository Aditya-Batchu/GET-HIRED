import { useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import {
  Building2,
  Download,
  FileSpreadsheet,
  History,
  PenLine,
  Upload,
} from 'lucide-react';
import { FileDropzone } from '../../components/common/FileDropzone';
import { PageHeader } from '../../components/common/PageHeader';
import {
  confirmCompanyImport,
  downloadCompaniesTemplate,
  fetchImportBatch,
  previewCompanyImport,
} from '../../services/importsApi';
import { ImportHistoryTab } from './ImportHistoryTab';
import { ImportPreviewPanel } from './ImportPreviewPanel';

export function CompanyUploadPage() {
  const { toast } = useOutletContext();
  const [activeTab, setActiveTab] = useState('upload');
  const [downloading, setDownloading] = useState(false);

  const [selectedFile, setSelectedFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [activeBatch, setActiveBatch] = useState(null);
  const [historyRefreshToken, setHistoryRefreshToken] = useState(0);

  const handleDownloadTemplate = async () => {
    setDownloading(true);
    try {
      const fileName = await downloadCompaniesTemplate();
      toast(`Downloaded template: ${fileName}`, 'success');
    } catch (error) {
      toast(error.message, 'error');
    } finally {
      setDownloading(false);
    }
  };

  const handlePreview = async () => {
    if (!selectedFile) return;
    setUploading(true);
    try {
      const response = await previewCompanyImport(selectedFile);
      setActiveBatch(response.data);
      toast('Spreadsheet validated. Review the preview table below.', 'info');
    } catch (error) {
      toast(error.message, 'error');
    } finally {
      setUploading(false);
    }
  };

  const handleConfirm = async () => {
    if (!activeBatch?._id) return;
    setConfirming(true);
    try {
      const response = await confirmCompanyImport(activeBatch._id);
      setActiveBatch(response.data);
      setHistoryRefreshToken((n) => n + 1);
      toast(
        `Imported ${response.data.createdCount} offering(s) and added ${response.data.newCompaniesCreatedCount} new company record(s).`,
        'success'
      );
    } catch (error) {
      toast(error.message, 'error');
    } finally {
      setConfirming(false);
    }
  };

  const handleInspectBatch = async (batchSummary) => {
    try {
      const fullBatch = await fetchImportBatch(batchSummary._id);
      setActiveBatch(fullBatch);
      setActiveTab('upload');
    } catch (error) {
      toast(error.message, 'error');
    }
  };

  const handleResetUpload = () => {
    setActiveBatch(null);
    setSelectedFile(null);
  };

  return (
    <>
      <PageHeader
        title="Company Data Upload"
        subtitle="Download the dynamic Excel template, link existing portal companies or enter new ones manually, preview every row, and confirm."
        actions={
          <button
            type="button"
            className="btn btn-teal"
            onClick={handleDownloadTemplate}
            disabled={downloading}
          >
            <Download size={16} />
            {downloading ? 'Preparing Template...' : 'Download Excel Template'}
          </button>
        }
      />

      <div className="tabs">
        <button
          type="button"
          className={`tab-btn ${activeTab === 'upload' ? 'active' : ''}`}
          onClick={() => setActiveTab('upload')}
        >
          <FileSpreadsheet size={15} />
          Upload &amp; Preview
        </button>
        <button
          type="button"
          className={`tab-btn ${activeTab === 'history' ? 'active' : ''}`}
          onClick={() => setActiveTab('history')}
        >
          <History size={15} />
          Import History
        </button>
      </div>

      {activeTab === 'upload' ? (
        <>
          <div className="columns-guide">
            <div className="guide-box listed">
              <Building2 size={20} color="#0f766e" style={{ flexShrink: 0, marginTop: 2 }} />
              <div>
                <h4>Column A — Listed Company (Select from Portal)</h4>
                <p>
                  Contains a live Excel dropdown of all <strong>ACTIVE</strong> companies already
                  added in Companies Master. Pick from this list and leave Column B blank.
                </p>
              </div>
            </div>

            <div className="guide-box manual">
              <PenLine size={20} color="#b45309" style={{ flexShrink: 0, marginTop: 2 }} />
              <div>
                <h4>Column B — Unlisted Company Name (Manual Entry)</h4>
                <p>
                  Only use this when the company is <strong>not yet listed</strong> in Column A.
                  Type the company name manually; confirming the import registers it automatically.
                </p>
              </div>
            </div>
          </div>

          {!activeBatch ? (
            <div className="card">
              <div className="card-body">
                <FileDropzone
                  file={selectedFile}
                  onFileSelect={setSelectedFile}
                  onError={(msg) => toast(msg, 'error')}
                  disabled={uploading}
                />

                <div
                  style={{
                    marginTop: 16,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 12,
                    flexWrap: 'wrap',
                  }}
                >
                  <span style={{ fontSize: 12.5, color: '#64748b' }}>
                    Nothing is saved until you review the preview and click <strong>Confirm Import</strong>.
                    Rows with both Column A and Column B filled are flagged as invalid.
                  </span>

                  <button
                    type="button"
                    className="btn btn-primary"
                    disabled={!selectedFile || uploading}
                    onClick={handlePreview}
                  >
                    <Upload size={16} />
                    {uploading ? 'Validating File...' : 'Upload & Preview'}
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <ImportPreviewPanel
              batch={activeBatch}
              confirming={confirming}
              onConfirm={handleConfirm}
              onReset={handleResetUpload}
            />
          )}
        </>
      ) : (
        <ImportHistoryTab
          refreshToken={historyRefreshToken}
          onInspectBatch={handleInspectBatch}
        />
      )}
    </>
  );
}
