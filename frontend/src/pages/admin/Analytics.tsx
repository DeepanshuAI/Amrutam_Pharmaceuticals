import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { TrendingUp, Users, Calendar, XCircle, Activity, Stethoscope } from 'lucide-react';
import { adminAppointmentApi, type Analytics } from '../../api/appointment.api';
import { Skeleton } from '../../components/ui/Skeleton';

interface StatCardProps {
  icon: React.ReactNode;
  label: string;
  value: string | number;
  sub?: string;
  gradient: string;
}
function StatCard({ icon, label, value, sub, gradient }: StatCardProps) {
  return (
    <div className={`rounded-2xl p-5 text-white shadow-sm ${gradient} relative overflow-hidden`}>
      <div className="absolute top-0 right-0 w-24 h-24 rounded-full bg-white/10 -translate-y-6 translate-x-6" />
      <div className="relative z-10">
        <div className="flex items-center gap-2 mb-3 opacity-90">{icon}<span className="text-sm font-medium">{label}</span></div>
        <p className="text-3xl font-bold">{value}</p>
        {sub && <p className="text-xs mt-1 opacity-75">{sub}</p>}
      </div>
    </div>
  );
}

interface BarProps { label: string; count: number; total: number; color: string }
function StatusBar({ label, count, total, color }: BarProps) {
  const pct = total > 0 ? Math.round((count / total) * 100) : 0;
  return (
    <div>
      <div className="flex justify-between text-sm mb-1">
        <span className="text-slate-600">{label.replace(/_/g, ' ')}</span>
        <span className="font-semibold text-slate-800">{count} <span className="text-xs text-slate-400">({pct}%)</span></span>
      </div>
      <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
        <div
          className={`h-full rounded-full transition-all duration-700 ${color}`}
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}

const STATUS_COLORS: Record<string, string> = {
  RESERVED:             'bg-amber-400',
  PAYMENT_PENDING:      'bg-orange-400',
  CONFIRMED:            'bg-emerald-500',
  CONSULTATION_STARTED: 'bg-blue-500',
  COMPLETED:            'bg-slate-400',
  CANCELLED:            'bg-rose-400',
};

export default function Analytics() {
  const { data, isLoading } = useQuery({
    queryKey: ['admin-analytics'],
    queryFn: () => adminAppointmentApi.getAnalytics(),
    refetchInterval: 60_000,
  });

  const stats: Analytics | undefined = data?.data?.data;

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
          {[1, 2, 3, 4, 5, 6].map(i => <Skeleton key={i} variant="rect" className="h-28" />)}
        </div>
      </div>
    );
  }

  if (!stats) return null;

  const totalDistribution = Object.values(stats.statusDistribution).reduce((a, b) => a + b, 0);

  return (
    <div className="max-w-5xl mx-auto space-y-8">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Analytics Dashboard</h1>
          <p className="text-sm text-slate-400 mt-1">Live counters · auto-refreshes every 60s</p>
        </div>
        <div className="flex items-center gap-2 text-sm text-emerald-600 font-medium">
          <Activity className="w-4 h-4 animate-pulse" />
          Live
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
        <StatCard
          icon={<Calendar className="w-5 h-5" />}
          label="Bookings Today"
          value={stats.bookingsToday}
          gradient="bg-gradient-to-br from-brand-500 to-brand-700"
        />
        <StatCard
          icon={<TrendingUp className="w-5 h-5" />}
          label="This Week"
          value={stats.bookingsThisWeek}
          sub={`${stats.bookingsThisMonth} this month`}
          gradient="bg-gradient-to-br from-violet-500 to-purple-700"
        />
        <StatCard
          icon={<XCircle className="w-5 h-5" />}
          label="Cancellation Rate"
          value={`${stats.cancellationRate}%`}
          sub={stats.cancellationRate < 10 ? 'Healthy' : 'Review needed'}
          gradient={stats.cancellationRate > 20
            ? 'bg-gradient-to-br from-rose-500 to-rose-700'
            : 'bg-gradient-to-br from-amber-500 to-orange-600'}
        />
        <StatCard
          icon={<Stethoscope className="w-5 h-5" />}
          label="Active Doctors"
          value={stats.activeDoctors}
          gradient="bg-gradient-to-br from-teal-500 to-emerald-600"
        />
        <StatCard
          icon={<Users className="w-5 h-5" />}
          label="Active Patients"
          value={stats.activePatients}
          sub="With non-cancelled bookings"
          gradient="bg-gradient-to-br from-blue-500 to-cyan-600"
        />
        <StatCard
          icon={<Activity className="w-5 h-5" />}
          label="Total Processed"
          value={totalDistribution}
          sub="All time"
          gradient="bg-gradient-to-br from-slate-600 to-slate-800"
        />
      </div>

      {/* Status Distribution */}
      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-6">
        <h2 className="text-base font-semibold text-slate-900 mb-5">Appointment Status Distribution</h2>
        {totalDistribution === 0 ? (
          <p className="text-slate-400 text-sm text-center py-4">No appointment data yet</p>
        ) : (
          <div className="space-y-4">
            {Object.entries(stats.statusDistribution)
              .sort(([, a], [, b]) => b - a)
              .map(([status, count]) => (
                <StatusBar
                  key={status}
                  label={status}
                  count={count}
                  total={totalDistribution}
                  color={STATUS_COLORS[status] ?? 'bg-slate-400'}
                />
              ))}
          </div>
        )}
      </div>

      {/* Cancellation Insight */}
      <div className={`rounded-2xl p-5 border ${
        stats.cancellationRate > 20
          ? 'bg-rose-50 border-rose-200'
          : 'bg-emerald-50 border-emerald-200'
      }`}>
        <h3 className={`font-semibold mb-1 ${stats.cancellationRate > 20 ? 'text-rose-700' : 'text-emerald-700'}`}>
          {stats.cancellationRate > 20 ? '⚠️ High Cancellation Rate' : '✅ Cancellation Rate Normal'}
        </h3>
        <p className={`text-sm ${stats.cancellationRate > 20 ? 'text-rose-600' : 'text-emerald-600'}`}>
          {stats.cancellationRate}% of processed appointments were cancelled.
          {stats.cancellationRate > 20
            ? ' Consider analyzing common cancellation reasons and improving patient engagement.'
            : ' Platform is performing well. Keep maintaining quality consultations.'}
        </p>
      </div>
    </div>
  );
}
