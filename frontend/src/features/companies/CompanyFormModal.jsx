import { useEffect, useState } from 'react';
import { Modal } from '../../components/common/Modal';
import { SelectInput, TextArea, TextInput } from '../../components/forms/FormFields';

const EMPTY_FORM = {
  companyCode: '',
  companyName: '',
  industry: '',
  location: '',
  website: '',
  description: '',
  status: 'ACTIVE',
};

export function CompanyFormModal({ open, initialData = null, saving = false, onSubmit, onClose }) {
  const isEditing = Boolean(initialData?._id);
  const [form, setForm] = useState(EMPTY_FORM);
  const [errors, setErrors] = useState({});

  useEffect(() => {
    if (!open) return;
    setErrors({});
    if (initialData) {
      setForm({
        companyCode: initialData.companyCode || '',
        companyName: initialData.companyName || '',
        industry: initialData.industry || '',
        location: initialData.location || '',
        website: initialData.website || '',
        description: initialData.description || '',
        status: initialData.status || 'ACTIVE',
      });
    } else {
      setForm(EMPTY_FORM);
    }
  }, [open, initialData]);

  const handleChange = (field) => (event) => {
    const value = event.target.value;
    setForm((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: '' }));
    }
  };

  const validate = () => {
    const nextErrors = {};
    if (!form.companyCode.trim() || form.companyCode.trim().length < 2) {
      nextErrors.companyCode = 'Code must be at least 2 characters (e.g., TCS, INFOSYS).';
    } else if (!/^[A-Za-z0-9_-]+$/.test(form.companyCode.trim())) {
      nextErrors.companyCode = 'Use only letters, numbers, underscores, or hyphens.';
    }

    if (!form.companyName.trim() || form.companyName.trim().length < 2) {
      nextErrors.companyName = 'Company name is required.';
    }

    if (form.website.trim()) {
      try {
        const parsed = new URL(
          form.website.trim().startsWith('http')
            ? form.website.trim()
            : `https://${form.website.trim()}`
        );
        if (!['http:', 'https:'].includes(parsed.protocol)) {
          nextErrors.website = 'Enter a valid URL.';
        }
      } catch {
        nextErrors.website = 'Enter a valid URL (e.g., https://example.com).';
      }
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    if (!validate()) return;
    onSubmit({
      companyCode: form.companyCode.trim().toUpperCase(),
      companyName: form.companyName.trim(),
      industry: form.industry.trim(),
      location: form.location.trim(),
      website: form.website.trim(),
      description: form.description.trim(),
      status: form.status,
    });
  };

  return (
    <Modal
      open={open}
      title={isEditing ? 'Edit Company Master Record' : 'Add New Company'}
      onClose={saving ? undefined : onClose}
      footer={
        <>
          <button type="button" className="btn btn-secondary" onClick={onClose} disabled={saving}>
            Cancel
          </button>
          <button type="submit" form="company-master-form" className="btn btn-primary" disabled={saving}>
            {saving ? 'Saving...' : isEditing ? 'Save Changes' : 'Add Company'}
          </button>
        </>
      }
    >
      <form id="company-master-form" className="form-grid" onSubmit={handleSubmit} noValidate>
        <TextInput
          label="Company Code"
          required
          placeholder="e.g., TCS, INFY, AMZN"
          value={form.companyCode}
          onChange={handleChange('companyCode')}
          error={errors.companyCode}
          disabled={saving}
        />

        <TextInput
          label="Company Name"
          required
          placeholder="e.g., Tata Consultancy Services"
          value={form.companyName}
          onChange={handleChange('companyName')}
          error={errors.companyName}
          disabled={saving}
        />

        <TextInput
          label="Industry"
          placeholder="e.g., IT Services, FinTech, Core"
          value={form.industry}
          onChange={handleChange('industry')}
          disabled={saving}
        />

        <TextInput
          label="Location"
          placeholder="e.g., Hyderabad, Bengaluru"
          value={form.location}
          onChange={handleChange('location')}
          disabled={saving}
        />

        <TextInput
          label="Website"
          placeholder="https://example.com"
          value={form.website}
          onChange={handleChange('website')}
          error={errors.website}
          disabled={saving}
        />

        <SelectInput
          label="Status"
          value={form.status}
          onChange={handleChange('status')}
          disabled={saving}
          options={[
            { value: 'ACTIVE', label: 'Active (Visible in Excel dropdown)' },
            { value: 'INACTIVE', label: 'Inactive (History preserved)' },
          ]}
        />

        <TextArea
          label="Description"
          placeholder="Optional overview of the company..."
          value={form.description}
          onChange={handleChange('description')}
          disabled={saving}
        />
      </form>
    </Modal>
  );
}
