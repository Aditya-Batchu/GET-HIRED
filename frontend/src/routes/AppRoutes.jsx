import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AdminLayout } from '../components/layout/AdminLayout';
import { CompaniesPage } from '../features/companies/CompaniesPage';
import { CompanyUploadPage } from '../features/imports/CompanyUploadPage';
import { OfferingsPage } from '../features/offerings/OfferingsPage';

export function AppRoutes({ toast }) {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Navigate to="/admin/companies" replace />} />
        <Route path="/admin" element={<AdminLayout toast={toast} />}>
          <Route index element={<Navigate to="/admin/companies" replace />} />
          <Route path="companies" element={<CompaniesPage />} />
          <Route path="imports" element={<CompanyUploadPage />} />
          <Route path="offerings" element={<OfferingsPage />} />
        </Route>
        <Route path="*" element={<Navigate to="/admin/companies" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
