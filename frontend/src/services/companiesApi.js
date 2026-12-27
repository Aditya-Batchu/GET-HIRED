import { apiClient } from './apiClient';

export async function fetchCompanies(params = {}) {
  const { data } = await apiClient.get('/companies', { params });
  return data;
}

export async function fetchCompanyOptions() {
  const { data } = await apiClient.get('/companies/options');
  return data.data || [];
}

export async function createCompany(payload) {
  const { data } = await apiClient.post('/companies', payload);
  return data;
}

export async function updateCompany(id, payload) {
  const { data } = await apiClient.patch(`/companies/${id}`, payload);
  return data;
}

export async function updateCompanyStatus(id, status) {
  const { data } = await apiClient.patch(`/companies/${id}/status`, { status });
  return data;
}
