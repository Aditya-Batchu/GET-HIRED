export function TextInput({ label, required, error, fullWidth = false, ...props }) {
  return (
    <label className={`form-field ${fullWidth ? 'full-width' : ''}`}>
      <span className="form-label">
        {label}
        {required && <span className="req">*</span>}
      </span>
      <input className={`form-input ${error ? 'has-error' : ''}`} {...props} />
      {error && <span className="form-error">{error}</span>}
    </label>
  );
}

export function TextArea({ label, required, error, fullWidth = true, ...props }) {
  return (
    <label className={`form-field ${fullWidth ? 'full-width' : ''}`}>
      <span className="form-label">
        {label}
        {required && <span className="req">*</span>}
      </span>
      <textarea className={`form-textarea ${error ? 'has-error' : ''}`} {...props} />
      {error && <span className="form-error">{error}</span>}
    </label>
  );
}

export function SelectInput({ label, required, error, options = [], fullWidth = false, ...props }) {
  return (
    <label className={`form-field ${fullWidth ? 'full-width' : ''}`}>
      <span className="form-label">
        {label}
        {required && <span className="req">*</span>}
      </span>
      <select className={`form-select ${error ? 'has-error' : ''}`} {...props}>
        {options.map((opt) => (
          <option key={opt.value} value={opt.value}>
            {opt.label}
          </option>
        ))}
      </select>
      {error && <span className="form-error">{error}</span>}
    </label>
  );
}
