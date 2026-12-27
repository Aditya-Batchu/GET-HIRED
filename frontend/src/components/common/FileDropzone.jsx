import { useRef, useState } from 'react';
import { FileSpreadsheet, Trash2, UploadCloud } from 'lucide-react';

function formatBytes(bytes = 0) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function FileDropzone({
  file,
  onFileSelect,
  onError,
  accept = '.xlsx',
  maxSizeMb = 5,
  disabled = false,
}) {
  const inputRef = useRef(null);
  const [dragging, setDragging] = useState(false);

  const validateAndPick = (candidate) => {
    if (!candidate) return;

    const lower = candidate.name.toLowerCase();
    if (!lower.endsWith('.xlsx')) {
      onError?.('Please upload a valid .xlsx Excel workbook.');
      return;
    }

    if (candidate.size > maxSizeMb * 1024 * 1024) {
      onError?.(`File exceeds the ${maxSizeMb} MB limit.`);
      return;
    }

    onFileSelect?.(candidate);
  };

  return (
    <div>
      <div
        className={`dropzone ${dragging ? 'dragging' : ''}`}
        onClick={() => !disabled && inputRef.current?.click()}
        onDragOver={(e) => {
          e.preventDefault();
          if (!disabled) setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          if (!disabled) validateAndPick(e.dataTransfer.files?.[0]);
        }}
      >
        <input
          ref={inputRef}
          type="file"
          accept={accept}
          hidden
          disabled={disabled}
          onChange={(e) => {
            validateAndPick(e.target.files?.[0]);
            e.target.value = '';
          }}
        />
        <div className="dropzone-icon">
          <UploadCloud size={22} />
        </div>
        <p className="dropzone-title">Drop your filled Excel template here, or click to browse</p>
        <p className="dropzone-sub">Accepted format: .xlsx (max {maxSizeMb} MB)</p>
      </div>

      {file && (
        <div className="selected-file-bar">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <FileSpreadsheet size={20} color="#0f766e" />
            <div>
              <div style={{ fontSize: 13.5, fontWeight: 600 }}>{file.name}</div>
              <div style={{ fontSize: 12, color: '#64748b' }}>{formatBytes(file.size)}</div>
            </div>
          </div>
          <button
            type="button"
            className="btn btn-ghost"
            onClick={() => onFileSelect?.(null)}
            disabled={disabled}
            title="Remove selected file"
          >
            <Trash2 size={16} />
            Remove
          </button>
        </div>
      )}
    </div>
  );
}
