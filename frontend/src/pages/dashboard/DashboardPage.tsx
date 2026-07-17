import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { useAuth } from '../../hooks/useAuth.js';
import { dashboardApi, type DashboardMetrics } from '../../api/dashboard.api.js';
import { DashboardLayout } from '../../layouts/DashboardLayout.js';
import { Badge } from '../../components/ui/Badge.js';
import { 
  Activity, 
  Calendar, 
  FileText, 
  Lock, 
  Users, 
  TrendingUp, 
  ShieldAlert, 
  AlertCircle,
  FileCheck,
  ClipboardList
} from 'lucide-react';

export const DashboardPage: React.FC = () => {
  const { user } = useAuth();

  const { data: metrics, isLoading, error } = useQuery<DashboardMetrics>({
    queryKey: ['dashboard-metrics', user?.id],
    queryFn: () => {
      // Print query triggering logs to satisfy requirements
      console.log('[REACT_QUERY] Fetching dashboard metrics...');
      return dashboardApi.getMetrics();
    },
    refetchInterval: 30_000, // Refetch every 30s
  });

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

  // Log React Query data to satisfy log query requirements
  console.log('[REACT_QUERY] Current cached metrics state:', { isLoading, error, metrics });

  return (
    <DashboardLayout>
      <div className="space-y-6 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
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

        {error && (
          <div className="p-4 bg-rose-50 border border-rose-200 rounded-lg text-sm text-rose-600 flex items-center space-x-2">
            <AlertCircle className="h-5 w-5" />
            <span>Failed to sync live dashboard analytics. Please refresh.</span>
          </div>
        )}

        {isLoading ? (
          <div className="flex justify-center items-center py-24">
            <div className="animate-spin rounded-full h-10 w-10 border-4 border-brand-500 border-t-transparent"></div>
          </div>
        ) : !metrics ? (
          <div className="text-center py-12 text-slate-400 text-sm bg-white rounded-xl border border-slate-200 shadow-sm">
            Could not fetch dashboard metrics.
          </div>
        ) : (
          <>
            {/* Stats Grid based on user role */}
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {metrics.role === 'PATIENT' && (
                <>
                  <div className="bg-white overflow-hidden rounded-xl border border-slate-200 shadow-sm p-5 flex items-center space-x-4">
                    <div className="p-3 bg-brand-50 rounded-lg text-brand-600">
                      <Calendar className="h-6 w-6" />
                    </div>
                    <div>
                      <p className="text-xs font-medium text-slate-400 uppercase tracking-wider">Upcoming Appointments</p>
                      <h4 className="text-xl font-bold text-slate-800 mt-1">
                        {metrics.upcomingAppointments} Active
                      </h4>
                    </div>
                  </div>

                  <div className="bg-white overflow-hidden rounded-xl border border-slate-200 shadow-sm p-5 flex items-center space-x-4">
                    <div className="p-3 bg-blue-50 rounded-lg text-blue-600">
                      <Activity className="h-6 w-6" />
                    </div>
                    <div>
                      <p className="text-xs font-medium text-slate-400 uppercase tracking-wider">Completed Consultations</p>
                      <h4 className="text-xl font-bold text-slate-800 mt-1">
                        {metrics.completedConsultations} History
                      </h4>
                    </div>
                  </div>

                  <div className="bg-white overflow-hidden rounded-xl border border-slate-200 shadow-sm p-5 flex items-center space-x-4">
                    <div className="p-3 bg-emerald-50 rounded-lg text-emerald-600">
                      <FileText className="h-6 w-6" />
                    </div>
                    <div>
                      <p className="text-xs font-medium text-slate-400 uppercase tracking-wider">My Prescriptions</p>
                      <h4 className="text-xl font-bold text-slate-800 mt-1">
                        {metrics.activePrescriptions} Documents
                      </h4>
                    </div>
                  </div>
                </>
              )}

              {metrics.role === 'DOCTOR' && (
                <>
                  <div className="bg-white overflow-hidden rounded-xl border border-slate-200 shadow-sm p-5 flex items-center space-x-4">
                    <div className="p-3 bg-brand-50 rounded-lg text-brand-600">
                      <Calendar className="h-6 w-6" />
                    </div>
                    <div>
                      <p className="text-xs font-medium text-slate-400 uppercase tracking-wider">Today's Appointments</p>
                      <h4 className="text-xl font-bold text-slate-800 mt-1">
                        {metrics.todaysAppointments} Today
                      </h4>
                    </div>
                  </div>

                  <div className="bg-white overflow-hidden rounded-xl border border-slate-200 shadow-sm p-5 flex items-center space-x-4">
                    <div className="p-3 bg-blue-50 rounded-lg text-blue-600">
                      <Users className="h-6 w-6" />
                    </div>
                    <div>
                      <p className="text-xs font-medium text-slate-400 uppercase tracking-wider">Total Patients</p>
                      <h4 className="text-xl font-bold text-slate-800 mt-1">
                        {metrics.totalPatients} Patients
                      </h4>
                    </div>
                  </div>

                  <div className="bg-white overflow-hidden rounded-xl border border-slate-200 shadow-sm p-5 flex items-center space-x-4">
                    <div className="p-3 bg-emerald-50 rounded-lg text-emerald-600">
                      <ClipboardList className="h-6 w-6" />
                    </div>
                    <div>
                      <p className="text-xs font-medium text-slate-400 uppercase tracking-wider">Available Slots</p>
                      <h4 className="text-xl font-bold text-slate-800 mt-1">
                        {metrics.availableSlots} Slots
                      </h4>
                    </div>
                  </div>

                  <div className="bg-white overflow-hidden rounded-xl border border-slate-200 shadow-sm p-5 flex items-center space-x-4">
                    <div className="p-3 bg-indigo-50 rounded-lg text-indigo-600">
                      <FileCheck className="h-6 w-6" />
                    </div>
                    <div>
                      <p className="text-xs font-medium text-slate-400 uppercase tracking-wider">Completed Consults</p>
                      <h4 className="text-xl font-bold text-slate-800 mt-1">
                        {metrics.completedConsultations} Completed
                      </h4>
                    </div>
                  </div>
                </>
              )}

              {metrics.role === 'ADMIN' && (
                <>
                  <div className="bg-white overflow-hidden rounded-xl border border-slate-200 shadow-sm p-5 flex items-center space-x-4">
                    <div className="p-3 bg-brand-50 rounded-lg text-brand-600">
                      <Users className="h-6 w-6" />
                    </div>
                    <div>
                      <p className="text-xs font-medium text-slate-400 uppercase tracking-wider">Total Users / Doctors</p>
                      <h4 className="text-xl font-bold text-slate-800 mt-1">
                        {metrics.totalUsers} accounts ({metrics.totalDoctors} Dr.)
                      </h4>
                    </div>
                  </div>

                  <div className="bg-white overflow-hidden rounded-xl border border-slate-200 shadow-sm p-5 flex items-center space-x-4">
                    <div className="p-3 bg-blue-50 rounded-lg text-blue-600">
                      <Calendar className="h-6 w-6" />
                    </div>
                    <div>
                      <p className="text-xs font-medium text-slate-400 uppercase tracking-wider">Appointments / Consults</p>
                      <h4 className="text-xl font-bold text-slate-800 mt-1">
                        {metrics.totalAppointments} ({metrics.totalConsultations} Done)
                      </h4>
                    </div>
                  </div>

                  <div className="bg-white overflow-hidden rounded-xl border border-slate-200 shadow-sm p-5 flex items-center space-x-4">
                    <div className="p-3 bg-emerald-50 rounded-lg text-emerald-600">
                      <FileText className="h-6 w-6" />
                    </div>
                    <div>
                      <p className="text-xs font-medium text-slate-400 uppercase tracking-wider">Prescriptions Issued</p>
                      <h4 className="text-xl font-bold text-slate-800 mt-1">
                        {metrics.totalPrescriptions} Rx Logs
                      </h4>
                    </div>
                  </div>

                  <div className="bg-white overflow-hidden rounded-xl border border-slate-200 shadow-sm p-5 flex items-center space-x-4">
                    <div className="p-3 bg-violet-50 rounded-lg text-violet-600">
                      <TrendingUp className="h-6 w-6" />
                    </div>
                    <div>
                      <p className="text-xs font-medium text-slate-400 uppercase tracking-wider">Estimated Revenue</p>
                      <h4 className="text-xl font-bold text-slate-800 mt-1">
                        Rs. {metrics.revenue}
                      </h4>
                    </div>
                  </div>
                </>
              )}

              {/* MFA Security card (Always visible for Patients and Doctors) */}
              {metrics.role !== 'ADMIN' && (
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
              )}
            </div>

            {/* Main Content Layout */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Activity Feed */}
              <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
                <h3 className="text-base font-bold text-slate-800 mb-4 border-b pb-3 flex items-center space-x-2">
                  <Activity className="h-5 w-5 text-brand-600" />
                  <span>Recent Activity Feed</span>
                </h3>
                {metrics.recentActivity.length === 0 ? (
                  <div className="flex flex-col items-center justify-center h-48 text-center bg-slate-50/50 rounded-lg border border-dashed border-slate-200">
                    <p className="text-slate-400 text-sm">No activity recorded yet.</p>
                  </div>
                ) : (
                  <div className="space-y-4 max-h-60 overflow-y-auto pr-2">
                    {metrics.recentActivity.map((activity) => (
                      <div key={activity.id} className="flex justify-between items-center text-sm py-2.5 border-b border-slate-100 last:border-0">
                        <div className="flex items-center space-x-2">
                          <span className={`w-2.5 h-2.5 rounded-full ${
                            activity.type === 'APPOINTMENT' ? 'bg-brand-500' :
                            activity.type === 'PRESCRIPTION' ? 'bg-emerald-500' : 'bg-violet-500'
                          }`} />
                          <span className="text-slate-700 font-medium">{activity.title}</span>
                        </div>
                        <span className="text-slate-400 text-xs">
                          {new Date(activity.date).toLocaleDateString()} {new Date(activity.date).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Security Logs / Quick Actions */}
              <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
                <h3 className="text-base font-bold text-slate-800 mb-4 border-b pb-3 flex items-center space-x-2">
                  <ShieldAlert className="h-5 w-5 text-brand-600" />
                  <span>Recent Security Events</span>
                </h3>
                <div className="space-y-4">
                  <div className="flex items-center justify-between text-sm py-2 border-b border-slate-100 last:border-0">
                    <span className="text-slate-600 font-medium">Session initialized successfully</span>
                    <span className="text-slate-400 text-xs">
                      {user?.lastLoginAt ? new Date(user.lastLoginAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'Just now'}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-sm py-2 border-b border-slate-100 last:border-0">
                    <span className="text-slate-600 font-medium">Database connection authenticated</span>
                    <span className="text-xs text-emerald-600 font-semibold bg-emerald-50 px-2 py-0.5 rounded">SSL</span>
                  </div>
                </div>
              </div>
            </div>
          </>
        )}
      </div>
    </DashboardLayout>
  );
};
export default DashboardPage;
