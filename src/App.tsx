import React from 'react';
import { AdminDataProvider, useAdminData } from './context/AdminDataContext';
import { AdminLogin } from './components/auth/AdminLogin';
import { Dashboard } from './components/Dashboard';
import { SystemShutdownScreen } from './components/common/SystemShutdownScreen';
import { MaintenanceScreen } from './components/common/MaintenanceScreen';

const AppContent: React.FC = () => {
  const { isAuthenticated, isMaintenanceActive, isSystemShutdown } = useAdminData();

  if (!isAuthenticated) {
    if (isMaintenanceActive) {
      return <MaintenanceScreen />;
    }
    if (isSystemShutdown) {
      return <SystemShutdownScreen />;
    }
    return <AdminLogin onSuccess={() => {}} />;
  }

  return <Dashboard />;
};

export default function App() {
  return (
    <AdminDataProvider>
      <AppContent />
    </AdminDataProvider>
  );
}

