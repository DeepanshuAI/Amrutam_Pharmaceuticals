import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Search, Calendar } from 'lucide-react';
import { adminAppointmentApi, type Appointment, type AppointmentStatus } from '../../api/appointment.api';
import { Badge } from '../../components/ui/Badge';
import { Skeleton } from '../../components/ui/Skeleton';

const STATUS_OPTIONS: AppointmentStatus[] = [
  'RESERVED', 'PAYMENT_PENDING', 'CONFIRMED', 'CONSULTATION_STARTED', 'COMPLETED', 'CANCELLED',
];

const STATUS_BADGE: Record<AppointmentStatus, { variant: 'primary' | 'warning' | 'success' | 'danger' | 'secondary' | 'info' }> = {
  RESERVED:             { variant: 'warning' },
  PAYMENT_PENDING:      { variant: 'warning' },
  CONFIRMED:            { variant: 'success' },
  CONSULTATION_STARTED: { variant: 'info' },
  COMPLETED:            { variant: 'secondary' },
  CANCELLED:            { variant: 'danger' },
};

function formatDateTime(d: string) {
  return new Date(d).toLocaleString('en-IN', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit', hour12: true });
}

function patientName(appt: Appointment) {
  if (!appt.patient?.profile) return appt.patient?.email ?? '—';
  return `${appt.patient.profile.firstName} ${appt.patient.profile.lastName}`;
}

export default function AdminAppointments() {
  const [statusFilter, setStatusFilter] = useState<AppointmentStatus | ''>('');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [page, setPage] = useState(1);

  const params = {
    ...(statusFilter ? { status: statusFilter } : {}),
    ...(fromDate ? { from: fromDate } : {}),
    ...(toDate ? { to: toDate } : {}),
    page,
    limit: 25,
  };

  const { data, isLoading } = useQuery({
    queryKey: ['admin-appointments', params],
    queryFn: () => adminAppointmentApi.getAllAppointments(params),
  });

  const result = data?.data?.data;
  const appointments: Appointment[] = result?.appointments ?? [];
  const total = result?.total ?? 0;
  const totalPages = Math.ceil(total / 25);

  const resetFilters = () => {
    setStatusFilter('');
    setFromDate('');
    setToDate('');
    setPage(1);
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-slate-900">All Appointments</h1>
        <span className="text-sm text-slate-500">{total} total</span>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-2xl border border-slate-100 p-4 flex flex-wrap gap-3 items-end">
        <div>
          <label className="text-xs font-semibold text-slate-500 uppercase block mb-1">Status</label>
          <select
            value={statusFilter}
            onChange={e => { setStatusFilter(e.target.value as AppointmentStatus | ''); setPage(1); }}
            className="border border-slate-200 rounded-xl px-3 py-2 text-sm focus:ring-2 focus:ring-brand-400 focus:outline-none"
          >
            <option value="">All Statuses</option>
            {STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace(/_/g, ' ')}</option>)}
          </select>
        </div>
        <div>
          <label className="text-xs font-semibold text-slate-500 uppercase block mb-1">
            <Calendar className="w-3 h-3 inline mr-1" />From
          </label>
          <input
            type="date"
            value={fromDate}
            onChange={e => { setFromDate(e.target.value); setPage(1); }}
            className="border border-slate-200 rounded-xl px-3 py-2 text-sm focus:ring-2 focus:ring-brand-400 focus:outline-none"
          />
        </div>
        <div>
          <label className="text-xs font-semibold text-slate-500 uppercase block mb-1">To</label>
          <input
            type="date"
            value={toDate}
            onChange={e => { setToDate(e.target.value); setPage(1); }}
            className="border border-slate-200 rounded-xl px-3 py-2 text-sm focus:ring-2 focus:ring-brand-400 focus:outline-none"
          />
        </div>
        <button
          onClick={resetFilters}
          className="text-sm text-slate-400 hover:text-brand-500 transition-colors px-2 py-2"
        >
          Clear filters
        </button>
      </div>

      {/* Table */}
      <div className="bg-white rounded-2xl border border-slate-100 overflow-hidden shadow-sm">
        {isLoading ? (
          <div className="p-6 space-y-3">
            {[1, 2, 3, 4, 5].map(i => <Skeleton key={i} variant="rect" className="h-10" />)}
          </div>
        ) : appointments.length === 0 ? (
          <div className="py-16 text-center">
            <Search className="w-10 h-10 text-slate-200 mx-auto mb-3" />
            <p className="text-slate-400">No appointments match your filters</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-100 text-left bg-slate-50">
                  <th className="px-4 py-3 text-xs font-semibold text-slate-400 uppercase">Patient</th>
                  <th className="px-4 py-3 text-xs font-semibold text-slate-400 uppercase">Doctor</th>
                  <th className="px-4 py-3 text-xs font-semibold text-slate-400 uppercase">Scheduled</th>
                  <th className="px-4 py-3 text-xs font-semibold text-slate-400 uppercase">Status</th>
                  <th className="px-4 py-3 text-xs font-semibold text-slate-400 uppercase">Fee</th>
                  <th className="px-4 py-3 text-xs font-semibold text-slate-400 uppercase">Payment</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {appointments.map(appt => (
                  <tr key={appt.id} className="hover:bg-slate-50 transition-colors">
                    <td className="px-4 py-3">
                      <p className="font-medium text-slate-800">{patientName(appt)}</p>
                      <p className="text-xs text-slate-400">{appt.patient?.email}</p>
                    </td>
                    <td className="px-4 py-3">
                      <p className="text-slate-700">{appt.doctor?.specialization ?? '—'}</p>
                    </td>
                    <td className="px-4 py-3 text-slate-600 whitespace-nowrap">
                      {formatDateTime(appt.scheduledStart)}
                    </td>
                    <td className="px-4 py-3">
                      <Badge variant={STATUS_BADGE[appt.status].variant}>
                        {appt.status.replace(/_/g, ' ')}
                      </Badge>
                    </td>
                    <td className="px-4 py-3 text-slate-700">
                      {appt.doctor?.consultationFee ? `₹${appt.doctor.consultationFee}` : '—'}
                    </td>
                    <td className="px-4 py-3">
                      <span className={`text-xs font-mono ${appt.paymentReference ? 'text-emerald-600' : 'text-slate-300'}`}>
                        {appt.paymentReference ?? '—'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="px-4 py-3 border-t border-slate-100 flex items-center justify-between">
            <p className="text-sm text-slate-500">
              Page {page} of {totalPages} · {total} results
            </p>
            <div className="flex gap-2">
              <button
                disabled={page === 1}
                onClick={() => setPage(p => p - 1)}
                className="px-3 py-1 rounded-lg border border-slate-200 text-sm disabled:opacity-40 hover:bg-slate-50"
              >
                Prev
              </button>
              <button
                disabled={page === totalPages}
                onClick={() => setPage(p => p + 1)}
                className="px-3 py-1 rounded-lg border border-slate-200 text-sm disabled:opacity-40 hover:bg-slate-50"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
