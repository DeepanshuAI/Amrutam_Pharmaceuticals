import React, { useState, useEffect } from 'react';
import { adminApi, type AdminUser } from '../../api/admin.api.js';
import { DashboardLayout } from '../../layouts/DashboardLayout.js';
import { Badge } from '../../components/ui/Badge.js';
import { Alert } from '../../components/ui/Alert.js';
import { Users, Mail, User, Shield, CheckCircle2, XCircle } from 'lucide-react';

export const UserManager: React.FC = () => {
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const fetchUsers = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await adminApi.getUsers();
      setUsers(data);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to load users');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  return (
    <DashboardLayout>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-8">
          <h1 className="text-2xl font-bold text-slate-900 flex items-center space-x-2">
            <Users className="h-7 w-7 text-brand-600" />
            <span>User Manager</span>
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            View all registered patient, doctor, and administrator accounts.
          </p>
        </div>

        {error && <Alert type="error" message={error} className="mb-6" />}

        {loading ? (
          <div className="flex justify-center items-center py-20">
            <div className="animate-spin rounded-full h-10 w-10 border-4 border-brand-500 border-t-transparent"></div>
          </div>
        ) : users.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-xl p-12 text-center shadow-sm">
            <Users className="h-12 w-12 text-slate-400 mx-auto mb-4" />
            <h3 className="text-lg font-semibold text-slate-900 mb-1">No Users Registered</h3>
          </div>
        ) : (
          <div className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden">
            <table className="min-w-full divide-y divide-slate-200">
              <thead className="bg-slate-50">
                <tr>
                  <th className="px-6 py-3.5 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">
                    User Details
                  </th>
                  <th className="px-6 py-3.5 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">
                    Email Address
                  </th>
                  <th className="px-6 py-3.5 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">
                    Access Level (Role)
                  </th>
                  <th className="px-6 py-3.5 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">
                    Status
                  </th>
                  <th className="px-6 py-3.5 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">
                    Joined Date
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-slate-200">
                {users.map((u) => (
                  <tr key={u.id} className="hover:bg-slate-50/50">
                    <td className="px-6 py-4.5 whitespace-nowrap">
                      <div className="flex items-center space-x-3">
                        <div className="h-9 w-9 rounded-full bg-slate-100 flex items-center justify-center text-slate-600 font-semibold">
                          {u.profile?.firstName?.[0]?.toUpperCase() || <User className="h-4 w-4" />}
                        </div>
                        <div>
                          <div className="text-sm font-semibold text-slate-900">
                            {u.profile?.firstName} {u.profile?.lastName}
                          </div>
                          {u.profile?.phoneNumber && (
                            <span className="text-xs text-slate-400 block">{u.profile.phoneNumber}</span>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4.5 whitespace-nowrap">
                      <span className="text-sm text-slate-600 flex items-center space-x-1.5">
                        <Mail className="h-4 w-4 text-slate-400" />
                        <span>{u.email}</span>
                      </span>
                    </td>
                    <td className="px-6 py-4.5 whitespace-nowrap">
                      {u.role === 'ADMIN' ? (
                        <Badge variant="danger">
                          <span className="flex items-center space-x-1">
                            <Shield className="h-3 w-3" />
                            <span>Admin</span>
                          </span>
                        </Badge>
                      ) : u.role === 'DOCTOR' ? (
                        <Badge variant="warning">
                          <span className="flex items-center space-x-1">
                            <CheckCircle2 className="h-3 w-3" />
                            <span>Doctor</span>
                          </span>
                        </Badge>
                      ) : (
                        <Badge variant="info">
                          <span className="flex items-center space-x-1">
                            <User className="h-3 w-3" />
                            <span>Patient</span>
                          </span>
                        </Badge>
                      )}
                    </td>
                    <td className="px-6 py-4.5 whitespace-nowrap">
                      {u.status === 'ACTIVE' ? (
                        <span className="flex items-center text-xs font-semibold text-emerald-600 space-x-1">
                          <CheckCircle2 className="h-4.5 w-4.5" />
                          <span>Active</span>
                        </span>
                      ) : (
                        <span className="flex items-center text-xs font-semibold text-rose-600 space-x-1">
                          <XCircle className="h-4.5 w-4.5" />
                          <span>Suspended</span>
                        </span>
                      )}
                    </td>
                    <td className="px-6 py-4.5 whitespace-nowrap text-sm text-slate-500">
                      {new Date(u.createdAt).toLocaleDateString(undefined, {
                        year: 'numeric',
                        month: 'short',
                        day: 'numeric',
                      })}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
};
