import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { Calendar, Clock, Video, X, ChevronRight } from 'lucide-react';
import { appointmentApi, type Appointment, type AppointmentStatus } from '../../api/appointment.api';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Skeleton } from '../../components/ui/Skeleton';
import { Alert } from '../../components/ui/Alert';

const STATUS_BADGE: Record<AppointmentStatus, { variant: 'primary' | 'warning' | 'success' | 'danger' | 'secondary' | 'info'; label: string }> = {
  RESERVED:             { variant: 'warning',   label: 'Reserved' },
  PAYMENT_PENDING:      { variant: 'warning',   label: 'Payment Pending' },
  CONFIRMED:            { variant: 'success',   label: 'Confirmed' },
  CONSULTATION_STARTED: { variant: 'info',      label: 'In Progress' },
  COMPLETED:            { variant: 'secondary', label: 'Completed' },
  CANCELLED:            { variant: 'danger',    label: 'Cancelled' },
};

function formatDate(d: string) {
  return new Date(d).toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });
}
function formatTime(d: string) {
  return new Date(d).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true });
}

interface CancelModalProps {
  appointment: Appointment;
  onClose: () => void;
  onConfirm: (reason: string) => void;
  loading: boolean;
}
function CancelModal({ appointment, onClose, onConfirm, loading }: CancelModalProps) {
  const [reason, setReason] = useState('');
  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full p-6">
        <h3 className="text-lg font-bold text-slate-900 mb-2">Cancel Appointment</h3>
        <p className="text-sm text-slate-500 mb-4">
          Cancel your appointment on <strong>{formatDate(appointment.scheduledStart)}</strong> at <strong>{formatTime(appointment.scheduledStart)}</strong>?
        </p>
        <textarea
          className="w-full border border-slate-200 rounded-xl p-3 text-sm resize-none h-24 focus:ring-2 focus:ring-brand-400 focus:outline-none"
          placeholder="Reason for cancellation (optional)"
          value={reason}
          onChange={e => setReason(e.target.value)}
        />
        <div className="flex gap-3 mt-4">
          <Button variant="outline" onClick={onClose}>Keep It</Button>
          <Button variant="danger" onClick={() => onConfirm(reason)} isLoading={loading}>
            Cancel Appointment
          </Button>
        </div>
      </div>
    </div>
  );
}

export default function AppointmentsPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [cancelTarget, setCancelTarget] = useState<Appointment | null>(null);
  const [error, setError] = useState<string | null>(null);

  const { data, isLoading } = useQuery({
    queryKey: ['my-appointments'],
    queryFn: () => appointmentApi.getMyAppointments(1, 50),
  });

  const appointments: Appointment[] = data?.data?.data?.appointments ?? [];

  const cancelMutation = useMutation({
    mutationFn: ({ id, reason }: { id: string; reason: string }) =>
      appointmentApi.cancelBooking(id, reason || undefined),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['my-appointments'] });
      setCancelTarget(null);
    },
    onError: (err: { response?: { data?: { message?: string } } }) =>
      setError(err.response?.data?.message ?? 'Cancellation failed'),
  });

  const payMutation = useMutation({
    mutationFn: async (appt: Appointment) => {
      await appointmentApi.initiatePayment(appt.id);
      return appointmentApi.confirmBooking(appt.id, `PAY-STUB-${Date.now()}`);
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['my-appointments'] }),
    onError: () => setError('Payment failed. Please try again.'),
  });

  const upcoming = appointments.filter(a =>
    !['COMPLETED', 'CANCELLED'].includes(a.status)
  );
  const past = appointments.filter(a =>
    ['COMPLETED', 'CANCELLED'].includes(a.status)
  );

  if (isLoading) {
    return (
      <div className="space-y-4">
        {[1, 2, 3].map(i => <Skeleton key={i} variant="rect" className="h-24" />)}
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-slate-900">My Appointments</h1>
        <Button variant="primary" size="sm" onClick={() => navigate('/doctors')}>
          Book New
        </Button>
      </div>

      {error && <Alert variant="error" message={error} onDismiss={() => setError(null)} />}

      {/* Upcoming */}
      <section>
        <h2 className="text-sm font-semibold text-slate-500 uppercase tracking-wide mb-3">
          Upcoming ({upcoming.length})
        </h2>
        {upcoming.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-100 p-10 text-center">
            <Calendar className="w-10 h-10 text-slate-300 mx-auto mb-3" />
            <p className="text-slate-400">No upcoming appointments</p>
            <Button variant="primary" size="sm" className="mt-4" onClick={() => navigate('/doctors')}>
              Find a Doctor
            </Button>
          </div>
        ) : (
          <div className="space-y-3">
            {upcoming.map(appt => (
              <AppointmentCard
                key={appt.id}
                appt={appt}
                onCancel={() => setCancelTarget(appt)}
                onPay={() => payMutation.mutate(appt)}
                payLoading={payMutation.isPending}
              />
            ))}
          </div>
        )}
      </section>

      {/* Past */}
      {past.length > 0 && (
        <section>
          <h2 className="text-sm font-semibold text-slate-500 uppercase tracking-wide mb-3">
            Past ({past.length})
          </h2>
          <div className="space-y-3">
            {past.map(appt => (
              <AppointmentCard key={appt.id} appt={appt} past />
            ))}
          </div>
        </section>
      )}

      {cancelTarget && (
        <CancelModal
          appointment={cancelTarget}
          onClose={() => setCancelTarget(null)}
          onConfirm={reason => cancelMutation.mutate({ id: cancelTarget.id, reason })}
          loading={cancelMutation.isPending}
        />
      )}
    </div>
  );
}

interface CardProps {
  appt: Appointment;
  past?: boolean;
  onCancel?: () => void;
  onPay?: () => void;
  payLoading?: boolean;
}
function AppointmentCard({ appt, past, onCancel, onPay, payLoading }: CardProps) {
  const navigate = useNavigate();
  const badge = STATUS_BADGE[appt.status];
  return (
    <div className={`bg-white rounded-2xl border shadow-sm p-5 transition-all ${past ? 'border-slate-100 opacity-80' : 'border-slate-200 hover:shadow-md'}`}>
      <div className="flex items-start justify-between gap-4">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap mb-2">
            <Badge variant={badge.variant}>{badge.label}</Badge>
            {appt.doctor && (
              <span className="text-xs text-slate-500">{appt.doctor.specialization}</span>
            )}
          </div>
          <div className="flex items-center gap-4 text-sm text-slate-600 flex-wrap">
            <span className="flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5 text-brand-400" />
              {formatDate(appt.scheduledStart)}
            </span>
            <span className="flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-brand-400" />
              {formatTime(appt.scheduledStart)} – {formatTime(appt.scheduledEnd)}
            </span>
            <span className="flex items-center gap-1.5">
              <Video className="w-3.5 h-3.5 text-brand-400" />
              Video
            </span>
          </div>
          {appt.doctor && (
            <p className="text-xs text-slate-400 mt-1">Fee: ₹{appt.doctor.consultationFee}</p>
          )}
        </div>
        <div className="flex flex-col gap-2 items-end shrink-0">
          {!past && appt.status === 'RESERVED' && (
            <Button size="sm" variant="primary" onClick={onPay} isLoading={payLoading}>
              Pay Now
            </Button>
          )}
          {!past && ['RESERVED', 'PAYMENT_PENDING', 'CONFIRMED'].includes(appt.status) && (
            <Button size="sm" variant="outline" onClick={onCancel}>
              <X className="w-3 h-3" /> Cancel
            </Button>
          )}
          <button
            onClick={() => navigate(`/bookings/${appt.id}`)}
            className="text-xs text-brand-500 hover:text-brand-700 flex items-center gap-0.5 mt-1"
          >
            Details <ChevronRight className="w-3 h-3" />
          </button>
        </div>
      </div>
    </div>
  );
}
