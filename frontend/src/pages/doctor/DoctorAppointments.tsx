import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Calendar, Clock, User, Video, PlayCircle, CheckCircle2, ChevronDown, ChevronUp } from 'lucide-react';
import { doctorAppointmentApi, type Appointment } from '../../api/appointment.api';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Skeleton } from '../../components/ui/Skeleton';
import { Alert } from '../../components/ui/Alert';

function formatDate(d: string) {
  return new Date(d).toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' });
}
function formatTime(d: string) {
  return new Date(d).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true });
}

function patientName(appt: Appointment) {
  if (!appt.patient?.profile) return appt.patient?.email ?? 'Patient';
  return `${appt.patient.profile.firstName} ${appt.patient.profile.lastName}`;
}

interface AppointmentRowProps {
  appt: Appointment;
  onStart: (id: string) => void;
  onComplete: (id: string) => void;
  starting: boolean;
  completing: boolean;
}
function AppointmentRow({ appt, onStart, onComplete, starting, completing }: AppointmentRowProps) {
  const [expanded, setExpanded] = useState(false);

  return (
    <div className="bg-white rounded-xl border border-slate-200 overflow-hidden transition-shadow hover:shadow-sm">
      <div
        className="flex items-center justify-between p-4 cursor-pointer"
        onClick={() => setExpanded(e => !e)}
      >
        {/* Time + Patient */}
        <div className="flex items-center gap-3 min-w-0">
          <div className="text-center min-w-[52px]">
            <p className="text-xs text-slate-400">{formatDate(appt.scheduledStart)}</p>
            <p className="text-sm font-bold text-brand-600">{formatTime(appt.scheduledStart)}</p>
          </div>
          <div className="w-px h-8 bg-slate-200 hidden sm:block" />
          <div className="min-w-0">
            <p className="font-medium text-slate-900 truncate">{patientName(appt)}</p>
            <p className="text-xs text-slate-400 truncate">{appt.patient?.email}</p>
          </div>
        </div>

        {/* Status + Actions */}
        <div className="flex items-center gap-3 shrink-0">
          {appt.status === 'CONFIRMED' && (
            <Badge variant="success">Confirmed</Badge>
          )}
          {appt.status === 'CONSULTATION_STARTED' && (
            <Badge variant="info">In Progress</Badge>
          )}
          {appt.status === 'COMPLETED' && (
            <Badge variant="secondary">Done</Badge>
          )}
          {appt.status === 'CONFIRMED' && (
            <Button
              size="sm"
              variant="primary"
              onClick={e => { e.stopPropagation(); onStart(appt.id); }}
              isLoading={starting}
            >
              <PlayCircle className="w-3.5 h-3.5" /> Start
            </Button>
          )}
          {appt.status === 'CONSULTATION_STARTED' && (
            <Button
              size="sm"
              variant="success"
              onClick={e => { e.stopPropagation(); onComplete(appt.id); }}
              isLoading={completing}
            >
              <CheckCircle2 className="w-3.5 h-3.5" /> Complete
            </Button>
          )}
          {expanded ? <ChevronUp className="w-4 h-4 text-slate-400" /> : <ChevronDown className="w-4 h-4 text-slate-400" />}
        </div>
      </div>

      {expanded && (
        <div className="border-t border-slate-100 bg-slate-50 p-4 grid grid-cols-2 gap-4 text-sm">
          <div>
            <p className="text-xs text-slate-400 mb-0.5">Patient</p>
            <p className="font-medium text-slate-700">{patientName(appt)}</p>
            {appt.patient?.profile?.phoneNumber && (
              <p className="text-xs text-slate-400">{appt.patient.profile.phoneNumber}</p>
            )}
          </div>
          <div>
            <p className="text-xs text-slate-400 mb-0.5">Time</p>
            <p className="font-medium text-slate-700">{formatTime(appt.scheduledStart)} – {formatTime(appt.scheduledEnd)}</p>
          </div>
          {appt.notes && (
            <div className="col-span-2">
              <p className="text-xs text-slate-400 mb-0.5">Patient Notes</p>
              <p className="text-slate-600 italic">"{appt.notes}"</p>
            </div>
          )}
          {appt.paymentReference && (
            <div>
              <p className="text-xs text-slate-400 mb-0.5">Payment Ref</p>
              <p className="font-mono text-xs text-emerald-600">{appt.paymentReference}</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default function DoctorAppointments() {
  const queryClient = useQueryClient();
  const [error, setError] = useState<string | null>(null);

  const { data, isLoading } = useQuery({
    queryKey: ['doctor-schedule'],
    queryFn: () => doctorAppointmentApi.getSchedule(),
    refetchInterval: 30_000,
  });

  const schedule = data?.data?.data;

  const startMutation = useMutation({
    mutationFn: doctorAppointmentApi.startConsultation,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['doctor-schedule'] }),
    onError: () => setError('Could not start consultation'),
  });

  const completeMutation = useMutation({
    mutationFn: doctorAppointmentApi.completeConsultation,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['doctor-schedule'] }),
    onError: () => setError('Could not complete consultation'),
  });

  if (isLoading) {
    return (
      <div className="space-y-4">
        {[1, 2, 3].map(i => <Skeleton key={i} variant="rect" className="h-16" />)}
      </div>
    );
  }

  const todayList: Appointment[] = schedule?.today ?? [];
  const upcomingList: Appointment[] = schedule?.upcoming ?? [];

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-slate-900">My Schedule</h1>
        <div className="flex items-center gap-2 text-sm text-slate-500">
          <div className="w-2 h-2 bg-emerald-400 rounded-full animate-pulse" />
          Live (auto-refresh every 30s)
        </div>
      </div>

      {error && <Alert variant="error" message={error} onDismiss={() => setError(null)} />}

      {/* Stats bar */}
      <div className="grid grid-cols-3 gap-3">
        {[
          { label: "Today's Appointments", value: todayList.length, icon: <Calendar className="w-4 h-4 text-brand-500" /> },
          { label: 'In Progress', value: todayList.filter(a => a.status === 'CONSULTATION_STARTED').length, icon: <Video className="w-4 h-4 text-blue-500" /> },
          { label: 'Upcoming', value: upcomingList.length, icon: <Clock className="w-4 h-4 text-amber-500" /> },
        ].map(stat => (
          <div key={stat.label} className="bg-white rounded-xl border border-slate-100 p-4 text-center">
            <div className="flex justify-center mb-1">{stat.icon}</div>
            <p className="text-2xl font-bold text-slate-900">{stat.value}</p>
            <p className="text-xs text-slate-400 mt-0.5">{stat.label}</p>
          </div>
        ))}
      </div>

      {/* Today */}
      <section>
        <h2 className="text-sm font-semibold text-slate-500 uppercase tracking-wide mb-3 flex items-center gap-2">
          <Calendar className="w-4 h-4" /> Today ({todayList.length})
        </h2>
        {todayList.length === 0 ? (
          <div className="bg-white rounded-xl border border-slate-100 p-8 text-center text-slate-400">
            No appointments today
          </div>
        ) : (
          <div className="space-y-2">
            {todayList.map(appt => (
              <AppointmentRow
                key={appt.id}
                appt={appt}
                onStart={startMutation.mutate}
                onComplete={completeMutation.mutate}
                starting={startMutation.isPending && startMutation.variables === appt.id}
                completing={completeMutation.isPending && completeMutation.variables === appt.id}
              />
            ))}
          </div>
        )}
      </section>

      {/* Upcoming */}
      <section>
        <h2 className="text-sm font-semibold text-slate-500 uppercase tracking-wide mb-3 flex items-center gap-2">
          <Clock className="w-4 h-4" /> Upcoming ({upcomingList.length})
        </h2>
        {upcomingList.length === 0 ? (
          <div className="bg-white rounded-xl border border-slate-100 p-6 text-center text-slate-400 text-sm">
            No upcoming confirmed appointments
          </div>
        ) : (
          <div className="space-y-2">
            {upcomingList.map(appt => (
              <AppointmentRow
                key={appt.id}
                appt={appt}
                onStart={startMutation.mutate}
                onComplete={completeMutation.mutate}
                starting={startMutation.isPending && startMutation.variables === appt.id}
                completing={completeMutation.isPending && completeMutation.variables === appt.id}
              />
            ))}
          </div>
        )}
      </section>

      {/* Patient list summary */}
      {[...todayList, ...upcomingList].length > 0 && (
        <section>
          <h2 className="text-sm font-semibold text-slate-500 uppercase tracking-wide mb-3 flex items-center gap-2">
            <User className="w-4 h-4" /> Patient List
          </h2>
          <div className="bg-white rounded-xl border border-slate-100 overflow-hidden">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-100 text-left">
                  <th className="px-4 py-3 text-xs font-semibold text-slate-400 uppercase">Patient</th>
                  <th className="px-4 py-3 text-xs font-semibold text-slate-400 uppercase">Date</th>
                  <th className="px-4 py-3 text-xs font-semibold text-slate-400 uppercase">Status</th>
                </tr>
              </thead>
              <tbody>
                {[...todayList, ...upcomingList].map(appt => (
                  <tr key={appt.id} className="border-b border-slate-50 hover:bg-slate-50">
                    <td className="px-4 py-3">
                      <p className="font-medium text-slate-800">{patientName(appt)}</p>
                      <p className="text-xs text-slate-400">{appt.patient?.email}</p>
                    </td>
                    <td className="px-4 py-3 text-slate-600">
                      {formatDate(appt.scheduledStart)}<br />
                      <span className="text-xs text-slate-400">{formatTime(appt.scheduledStart)}</span>
                    </td>
                    <td className="px-4 py-3">
                      <Badge variant={appt.status === 'CONFIRMED' ? 'success' : appt.status === 'CONSULTATION_STARTED' ? 'info' : 'warning'}>
                        {appt.status.replace('_', ' ')}
                      </Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}
