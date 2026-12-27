import { apiClient } from './apiClient';

export async function downloadCompaniesTemplate() {
  const response = await apiClient.get('/imports/templates/companies', {
    responseType: 'blob',
  });

  const disposition = response.headers['content-disposition'] || '';
  const match = disposition.match(/filename="?([^"]+)"?/i);
  const fileName = match ? match[1] : 'RGUKT_Company_Data_Template.xlsx';

  const url = window.URL.createObjectURL(new Blob([response.data]));
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', fileName);
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.URL.revokeObjectURL(url);

  return fileName;
}

export async function previewCompanyImport(file) {
  const formData = new FormData();
  formData.append('file', file);

  const { data } = await apiClient.post('/imports/preview', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return data;
}

export async function confirmCompanyImport(batchId) {
  const { data } = await apiClient.post(`/imports/${batchId}/confirm`);
  return data;
}

export async function fetchImportHistory(params = {}) {
  const { data } = await apiClient.get('/imports', { params });
  return data;
}

export async function fetchImportBatch(batchId) {
  const { data } = await apiClient.get(`/imports/${batchId}`);
  return data.data;
}

export async function fetchImportBatchErrors(batchId) {
  const { data } = await apiClient.get(`/imports/${batchId}/errors`);
  return data.data;
}
