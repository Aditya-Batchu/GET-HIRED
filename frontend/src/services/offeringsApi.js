import { apiClient } from './apiClient';

export async function fetchOfferings(params = {}) {
  const { data } = await apiClient.get('/offerings', { params });
  return data;
}

export async function updateOfferingStatus(id, status) {
  const { data } = await apiClient.patch(`/offerings/${id}/status`, { status });
  return data;
}
