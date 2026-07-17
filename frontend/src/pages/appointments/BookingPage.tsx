import { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery, useMutation } from '@tanstack/react-query';
import { v4 as uuidv4 } from 'uuid';
import { Calendar, Clock, Video, CreditCard, CheckCircle, X } from 'lucide-react';
import { doctorApi } from '../../api/doctor.api';
import { appointmentApi } from '../../api/appointment.api';
import type { AvailabilitySlot } from '../../api/doctor.api';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { Alert } from '../../components/ui/Alert';

type BookingStep = 'select' | 'confirm' | 'payment' | 'done';

interface BookingState {
  step: BookingStep;
  selectedSlot: AvailabilitySlot | null;
  appointmentId: string | null;
  timeLeft: number; // seconds
}

// 10-minute countdown
const RESERVATION_TIMEOUT = 10 * 60;

function groupSlotsByDate(slots: AvailabilitySlot[]) {
  const groups: Record<string, AvailabilitySlot[]> = {};
  for (const slot of slots) {
    const date = new Date(slot.startTime).toLocaleDateString('en-IN', {
      weekday: 'long', year: 'numeric', month: 'long', day: 'numeric',
    });
    groups[date] = [...(groups[date] ?? []), slot];
  }
  return groups;
}

function formatTime(date: string) {
  return new Date(date).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true });
}

function formatCountdown(seconds: number) {
  const m = Math.floor(seconds / 60).toString().padStart(2, '0');
  const s = (seconds % 60).toString().padStart(2, '0');
  return `${m}:${s}`;
}

export default function BookingPage() {
  const { doctorId } = useParams<{ doctorId: string }>();
  const navigate = useNavigate();

  const [booking, setBooking] = useState<BookingState>({
    step: 'select',
    selectedSlot: null,
    appointmentId: null,
    timeLeft: RESERVATION_TIMEOUT,
  });
  const [error, setError] = useState<string | null>(null);
  const [idempotencyKey] = useState(() => uuidv4());

  // Load doctor profile with slots
  const { data, isLoading } = useQuery({
    queryKey: ['doctor', doctorId],
    queryFn: () => doctorApi.getDoctorDetails(doctorId!),
    enabled: !!doctorId,
  });

  const doctor = data;
  const availableSlots = (doctor?.availabilitySlots ?? []).filter(
    s => s.status === 'AVAILABLE'
  );
  const slotsByDate = groupSlotsByDate(availableSlots);

  // Countdown timer after reservation
  useEffect(() => {
    if (booking.step !== 'payment') return;
    if (booking.timeLeft <= 0) {
      setBooking(b => ({ ...b, step: 'select', selectedSlot: null, appointmentId: null, timeLeft: RESERVATION_TIMEOUT }));
      setError('Your reservation expired. Please select a new slot.');
      return;
    }
    const t = setTimeout(() => setBooking(b => ({ ...b, timeLeft: b.timeLeft - 1 })), 1000);
    return () => clearTimeout(t);
  }, [booking.step, booking.timeLeft]);

  // Mutations
  const bookMutation = useMutation({
    mutationFn: (slot: AvailabilitySlot) =>
      appointmentApi.bookSlot(slot.id, undefined, idempotencyKey),
    onSuccess: (res, slot) => {
      setBooking(b => ({
        ...b,
        step: 'payment',
        selectedSlot: slot,
        appointmentId: res.data.data.id,
        timeLeft: RESERVATION_TIMEOUT,
      }));
      setError(null);
    },
    onError: (err: { response?: { data?: { message?: string } } }) => {
      setError(err.response?.data?.message ?? 'Failed to reserve slot. Please try again.');
    },
  });

  const paymentMutation = useMutation({
    mutationFn: (id: string) => appointmentApi.initiatePayment(id),
    onSuccess: () => confirmMutation.mutate(booking.appointmentId!),
    onError: () => setError('Payment initiation failed.'),
  });

  const confirmMutation = useMutation({
    mutationFn: (id: string) => appointmentApi.confirmBooking(id, `PAY-${uuidv4().slice(0, 8).toUpperCase()}`),
    onSuccess: () => setBooking(b => ({ ...b, step: 'done' })),
    onError: () => setError('Booking confirmation failed.'),
  });

  const handleSelectSlot = useCallback((slot: AvailabilitySlot) => {
    setBooking(b => ({ ...b, step: 'confirm', selectedSlot: slot }));
    setError(null);
  }, []);

  const handleConfirmSlot = useCallback(() => {
    if (!booking.selectedSlot) return;
    bookMutation.mutate(booking.selectedSlot);
  }, [booking.selectedSlot, bookMutation]);

  const handlePayAndConfirm = useCallback(() => {
    if (!booking.appointmentId) return;
    paymentMutation.mutate(booking.appointmentId);
  }, [booking.appointmentId, paymentMutation]);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-64">
        <div className="animate-spin rounded-full h-10 w-10 border-4 border-brand-500 border-t-transparent" />
      </div>
    );
  }

  if (!doctor) {
    return <div className="p-8 text-center text-slate-500">Doctor not found.</div>;
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Doctor summary */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-6 flex items-center gap-4">
        <div className="w-16 h-16 rounded-full bg-gradient-to-br from-brand-400 to-brand-600 flex items-center justify-center text-white text-2xl font-bold">
          {doctor.specialization?.[0] ?? 'D'}
        </div>
        <div>
          <h1 className="text-xl font-bold text-slate-900">{doctor.specialization}</h1>
          <p className="text-sm text-slate-500">{doctor.qualifications} · {doctor.yearsOfExperience}y exp</p>
          <div className="flex items-center gap-3 mt-1">
            <Badge variant="success">Verified</Badge>
            <span className="text-sm font-medium text-brand-600">₹{doctor.consultationFee}</span>
          </div>
        </div>
      </div>

      {error && <Alert variant="error" message={error} onDismiss={() => setError(null)} />}

      {/* STEP: Select slot */}
      {booking.step === 'select' && (
        <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-6">
          <h2 className="text-lg font-semibold text-slate-900 mb-4 flex items-center gap-2">
            <Calendar className="w-5 h-5 text-brand-500" />
            Select a time slot
          </h2>
          {Object.keys(slotsByDate).length === 0 ? (
            <p className="text-slate-500 text-center py-8">No available slots at the moment.</p>
          ) : (
            <div className="space-y-6">
              {Object.entries(slotsByDate).map(([date, slots]) => (
                <div key={date}>
                  <h3 className="text-sm font-semibold text-slate-500 uppercase tracking-wide mb-3">{date}</h3>
                  <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-2">
                    {slots.map(slot => (
                      <button
                        key={slot.id}
                        onClick={() => handleSelectSlot(slot)}
                        className="py-2 px-3 rounded-xl border-2 border-brand-200 bg-brand-50 hover:bg-brand-100 hover:border-brand-400 text-brand-700 text-sm font-medium transition-all duration-150 focus:outline-none focus:ring-2 focus:ring-brand-500"
                      >
                        <Clock className="w-3 h-3 mx-auto mb-0.5" />
                        {formatTime(slot.startTime)}
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* STEP: Confirm selection */}
      {booking.step === 'confirm' && booking.selectedSlot && (
        <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-6">
          <h2 className="text-lg font-semibold text-slate-900 mb-4">Confirm your slot</h2>
          <div className="bg-slate-50 rounded-xl p-4 space-y-3 mb-6">
            <div className="flex items-center gap-3">
              <Calendar className="w-4 h-4 text-brand-500" />
              <span className="text-sm text-slate-700">
                {new Date(booking.selectedSlot.startTime).toLocaleDateString('en-IN', { dateStyle: 'full' })}
              </span>
            </div>
            <div className="flex items-center gap-3">
              <Clock className="w-4 h-4 text-brand-500" />
              <span className="text-sm text-slate-700">
                {formatTime(booking.selectedSlot.startTime)} – {formatTime(booking.selectedSlot.endTime)}
              </span>
            </div>
            <div className="flex items-center gap-3">
              <Video className="w-4 h-4 text-brand-500" />
              <span className="text-sm text-slate-700">{doctor.consultationMode} consultation</span>
            </div>
            <div className="flex items-center gap-3">
              <CreditCard className="w-4 h-4 text-brand-500" />
              <span className="text-sm text-slate-700 font-medium">₹{doctor.consultationFee}</span>
            </div>
          </div>
          <div className="flex gap-3">
            <Button variant="outline" onClick={() => setBooking(b => ({ ...b, step: 'select' }))}>
              Back
            </Button>
            <Button
              variant="primary"
              onClick={handleConfirmSlot}
              isLoading={bookMutation.isPending}
            >
              Reserve Slot
            </Button>
          </div>
        </div>
      )}

      {/* STEP: Payment */}
      {booking.step === 'payment' && booking.selectedSlot && (
        <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-6">
          <div className="flex items-start justify-between mb-4">
            <h2 className="text-lg font-semibold text-slate-900">Complete Payment</h2>
            <div className={`text-sm font-mono font-bold px-3 py-1 rounded-full ${
              booking.timeLeft < 120 ? 'bg-red-100 text-red-700' : 'bg-amber-100 text-amber-700'
            }`}>
              ⏱ {formatCountdown(booking.timeLeft)}
            </div>
          </div>
          <p className="text-sm text-slate-500 mb-6">
            Your slot is <strong>reserved</strong>. Complete payment within the timer to confirm.
          </p>

          {/* Payment stub */}
          <div className="bg-gradient-to-br from-slate-800 to-slate-900 rounded-xl p-5 mb-6 text-white">
            <p className="text-xs text-slate-400 mb-1">Amount Due</p>
            <p className="text-3xl font-bold">₹{doctor.consultationFee}</p>
            <p className="text-xs text-slate-400 mt-3">Secure payment powered by Amrutam Pay</p>
          </div>

          <div className="flex gap-3">
            <Button
              variant="outline"
              onClick={() => {
                if (booking.appointmentId) {
                  appointmentApi.cancelBooking(booking.appointmentId, 'Payment cancelled by user').catch(() => null);
                }
                setBooking(b => ({ ...b, step: 'select', selectedSlot: null, appointmentId: null, timeLeft: RESERVATION_TIMEOUT }));
              }}
            >
              <X className="w-4 h-4" /> Cancel
            </Button>
            <Button
              variant="primary"
              onClick={handlePayAndConfirm}
              isLoading={paymentMutation.isPending || confirmMutation.isPending}
            >
              <CreditCard className="w-4 h-4" /> Pay ₹{doctor.consultationFee}
            </Button>
          </div>
        </div>
      )}

      {/* STEP: Done */}
      {booking.step === 'done' && (
        <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-10 text-center">
          <div className="w-16 h-16 bg-emerald-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <CheckCircle className="w-8 h-8 text-emerald-600" />
          </div>
          <h2 className="text-2xl font-bold text-slate-900 mb-2">Booking Confirmed! 🎉</h2>
          <p className="text-slate-500 mb-6">
            Your appointment with {doctor.specialization} specialist on{' '}
            {booking.selectedSlot
              ? new Date(booking.selectedSlot.startTime).toLocaleDateString('en-IN', { dateStyle: 'medium' })
              : ''}{' '}
            is confirmed.
          </p>
          <div className="flex gap-3 justify-center">
            <Button variant="outline" onClick={() => navigate('/appointments')}>
              View My Appointments
            </Button>
            <Button variant="primary" onClick={() => navigate('/doctors')}>
              Browse More Doctors
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
