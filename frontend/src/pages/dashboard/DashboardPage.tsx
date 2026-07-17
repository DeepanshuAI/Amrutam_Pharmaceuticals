import React from 'react';
import { useAuth } from '../../hooks/useAuth.js';
import { DashboardLayout } from '../../layouts/DashboardLayout.js';
import { Badge } from '../../components/ui/Badge.js';
import { Activity, Calendar, FileText, Lock } from 'lucide-react';

export const DashboardPage: React.FC = () => {
  const { user } = useAuth();

  const getRoleVariant = (role?: string) => {
    switch (role) {
      case 'ADMIN':
        return 'danger';
      case 'DOCTOR':
        return 'info';
      default:
        return 'success';
    }
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Welcome Header */}
        <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold text-slate-900">
              Welcome back, {user?.profile?.firstName} {user?.profile?.lastName}!
            </h2>
            <p className="text-slate-500 text-sm mt-1">
              Here is what's happening with your Amrutam medical profile today.
            </p>
          </div>
          <div className="flex items-center space-x-2">
            <span className="text-slate-400 text-xs">Access Level:</span>
            <Badge variant={getRoleVariant(user?.role)}>{user?.role}</Badge>
          </div>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          <div className="bg-white overflow-hidden rounded-xl border border-slate-200 shadow-sm p-5 flex items-center space-x-4">
            <div className="p-3 bg-brand-50 rounded-lg text-brand-600">
              <Calendar className="h-6 w-6" />
            </div>
            <div>
              <p className="text-xs font-medium text-slate-400 uppercase tracking-wider">Appointments</p>
              <h4 className="text-xl font-bold text-slate-800 mt-1">0 Active</h4>
            </div>
          </div>

          <div className="bg-white overflow-hidden rounded-xl border border-slate-200 shadow-sm p-5 flex items-center space-x-4">
            <div className="p-3 bg-blue-50 rounded-lg text-blue-600">
              <Activity className="h-6 w-6" />
            </div>
            <div>
              <p className="text-xs font-medium text-slate-400 uppercase tracking-wider">Consultations</p>
              <h4 className="text-xl font-bold text-slate-800 mt-1">0 History</h4>
            </div>
          </div>

          <div className="bg-white overflow-hidden rounded-xl border border-slate-200 shadow-sm p-5 flex items-center space-x-4">
            <div className="p-3 bg-emerald-50 rounded-lg text-emerald-600">
              <FileText className="h-6 w-6" />
            </div>
            <div>
              <p className="text-xs font-medium text-slate-400 uppercase tracking-wider">Prescriptions</p>
              <h4 className="text-xl font-bold text-slate-800 mt-1">0 Documents</h4>
            </div>
          </div>

          <div className="bg-white overflow-hidden rounded-xl border border-slate-200 shadow-sm p-5 flex items-center space-x-4">
            <div className="p-3 bg-amber-50 rounded-lg text-amber-600">
              <Lock className="h-6 w-6" />
            </div>
            <div>
              <p className="text-xs font-medium text-slate-400 uppercase tracking-wider">MFA Security</p>
              <h4 className="text-sm font-bold text-slate-800 mt-1">
                {user?.mfaEnabled ? 'Enabled' : 'Disabled'}
              </h4>
            </div>
          </div>
        </div>

        {/* Placeholder cards */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
            <h3 className="text-base font-bold text-slate-800 mb-4 border-b pb-3">Upcoming Schedules</h3>
            <div className="flex flex-col items-center justify-center h-48 text-center bg-slate-50/50 rounded-lg border border-dashed border-slate-200">
              <p className="text-slate-400 text-sm">No scheduled consultations for this week.</p>
            </div>
          </div>

          <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
            <h3 className="text-base font-bold text-slate-800 mb-4 border-b pb-3">Recent Security Events</h3>
            <div className="space-y-4">
              <div className="flex items-center justify-between text-sm py-2 border-b border-slate-100 last:border-0">
                <span className="text-slate-600 font-medium">Session initialized successfully</span>
                <span className="text-slate-400 text-xs">{new Date(user?.lastLoginAt || '').toLocaleTimeString()}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
};
export default DashboardPage;
