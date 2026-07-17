import React, { useState, useEffect } from 'react';
import { adminApi, type AdminAuditLog } from '../../api/admin.api.js';
import { DashboardLayout } from '../../layouts/DashboardLayout.js';
import { Badge } from '../../components/ui/Badge.js';
import { Alert } from '../../components/ui/Alert.js';
import { ShieldAlert, Terminal, Eye, Calendar, Globe } from 'lucide-react';

export const AuditLogs: React.FC = () => {
  const [logs, setLogs] = useState<AdminAuditLog[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedMetadata, setSelectedMetadata] = useState<any | null>(null);

  const fetchLogs = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await adminApi.getAuditLogs();
      setLogs(data);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to load audit logs');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLogs();
  }, []);

  const getActionBadgeVariant = (action: string): 'primary' | 'secondary' | 'success' | 'warning' | 'danger' | 'info' | undefined => {
    if (action.includes('FAIL') || action.includes('LOCK')) return 'danger';
    if (action.includes('LOGIN') || action.includes('LOGOUT')) return 'success';
    if (action.includes('REGISTER')) return 'info';
    return 'secondary';
  };

  return (
    <DashboardLayout>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-8">
          <h1 className="text-2xl font-bold text-slate-900 flex items-center space-x-2">
            <ShieldAlert className="h-7 w-7 text-brand-600" />
            <span>Security Logs</span>
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Real-time identity access audit logs and configuration mutation checks.
          </p>
        </div>

        {error && <Alert type="error" message={error} className="mb-6" />}

        {selectedMetadata && (
          <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <div className="bg-white rounded-xl max-w-lg w-full border border-slate-200 shadow-xl overflow-hidden">
              <div className="px-6 py-4.5 bg-slate-950 text-white flex justify-between items-center">
                <h3 className="font-bold flex items-center space-x-2">
                  <Terminal className="h-5 w-5 text-emerald-400" />
                  <span>Metadata JSON Payload</span>
                </h3>
                <button
                  onClick={() => setSelectedMetadata(null)}
                  className="text-slate-400 hover:text-white font-semibold text-lg"
                >
                  &times;
                </button>
              </div>
              <div className="p-6">
                <pre className="text-xs bg-slate-900 text-slate-100 p-4 rounded-lg overflow-x-auto max-h-80 font-mono">
                  {JSON.stringify(selectedMetadata, null, 2)}
                </pre>
              </div>
              <div className="px-6 py-3.5 bg-slate-50 border-t border-slate-100 flex justify-end">
                <button
                  onClick={() => setSelectedMetadata(null)}
                  className="px-4 py-2 text-sm font-semibold text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        )}

        {loading ? (
          <div className="flex justify-center items-center py-20">
            <div className="animate-spin rounded-full h-10 w-10 border-4 border-brand-500 border-t-transparent"></div>
          </div>
        ) : logs.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-xl p-12 text-center shadow-sm">
            <ShieldAlert className="h-12 w-12 text-slate-400 mx-auto mb-4" />
            <h3 className="text-lg font-semibold text-slate-900 mb-1">No Security Logs Recorded</h3>
          </div>
        ) : (
          <div className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden">
            <table className="min-w-full divide-y divide-slate-200">
              <thead className="bg-slate-50">
                <tr>
                  <th className="px-6 py-3.5 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">
                    Timestamp
                  </th>
                  <th className="px-6 py-3.5 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">
                    Initiator User
                  </th>
                  <th className="px-6 py-3.5 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">
                    Trigger Event
                  </th>
                  <th className="px-6 py-3.5 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">
                    IP Address & Client
                  </th>
                  <th className="px-6 py-3.5 text-center text-xs font-semibold text-slate-500 uppercase tracking-wider">
                    Payload
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-slate-200">
                {logs.map((log) => (
                  <tr key={log.id} className="hover:bg-slate-50/50">
                    <td className="px-6 py-4.5 whitespace-nowrap text-sm text-slate-600 flex items-center space-x-1.5 mt-0.5">
                      <Calendar className="h-4 w-4 text-slate-400" />
                      <span>{new Date(log.createdAt).toLocaleString()}</span>
                    </td>
                    <td className="px-6 py-4.5 whitespace-nowrap">
                      {log.user ? (
                        <div>
                          <span className="text-sm font-semibold text-slate-900 block">{log.user.email}</span>
                          <span className="text-xxs text-slate-400 block uppercase tracking-wider">{log.user.role}</span>
                        </div>
                      ) : (
                        <span className="text-sm italic text-slate-400">Anonymous System</span>
                      )}
                    </td>
                    <td className="px-6 py-4.5 whitespace-nowrap">
                      <Badge variant={getActionBadgeVariant(log.action)}>{log.action}</Badge>
                    </td>
                    <td className="px-6 py-4.5 whitespace-nowrap">
                      <div className="flex items-center space-x-1.5 text-sm text-slate-600">
                        <Globe className="h-4 w-4 text-slate-400" />
                        <span>{log.ipAddress || 'Internal'}</span>
                      </div>
                      {log.userAgent && (
                        <span className="text-xxs text-slate-400 block max-w-xs truncate" title={log.userAgent}>
                          {log.userAgent}
                        </span>
                      )}
                    </td>
                    <td className="px-6 py-4.5 whitespace-nowrap text-center text-sm">
                      {log.metadata ? (
                        <button
                          onClick={() => setSelectedMetadata(log.metadata)}
                          className="inline-flex items-center space-x-1 text-xs font-semibold text-brand-600 hover:text-brand-500 bg-brand-50 hover:bg-brand-100/80 px-2.5 py-1.5 rounded-lg transition-colors"
                        >
                          <Eye className="h-3.5 w-3.5" />
                          <span>View JSON</span>
                        </button>
                      ) : (
                        <span className="text-xs text-slate-400">Empty</span>
                      )}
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
