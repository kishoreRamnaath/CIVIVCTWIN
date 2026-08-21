import React from 'react';
import { AdminDashboard } from '../admin/AdminDashboard';

interface AdminPortalProps {
  onRefreshData?: () => Promise<void>;
  onExitToPublicView?: () => void;
}

export const AdminPortal: React.FC<AdminPortalProps> = ({ onRefreshData, onExitToPublicView }) => {
  return <AdminDashboard onExitToPublicView={onExitToPublicView} />;
};

export default AdminPortal;
