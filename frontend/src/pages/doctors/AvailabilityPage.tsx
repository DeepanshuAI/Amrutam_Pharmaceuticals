import React, { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { doctorApi, type AvailabilitySlot } from '../../api/doctor.api.js';
import { DashboardLayout } from '../../layouts/DashboardLayout.js';
import { FormField } from '../../components/ui/FormField.js';
import { Input } from '../../components/ui/Input.js';
import { Button } from '../../components/ui/Button.js';
import { Alert } from '../../components/ui/Alert.js';
import { Badge } from '../../components/ui/Badge.js';
import { CalendarDays, Trash2, Sparkles, RefreshCw, PlusCircle, ToggleLeft } from 'lucide-react';

const singleSlotSchema = z.object({
  date: z.string().min(1, 'Date selection is required'),
  startTime: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Format must be HH:MM'),
  endTime: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Format must be HH:MM'),
}).refine((data) => {
  const [startHour, startMin] = data.startTime.split(':').map(Number);
  const [endHour, endMin] = data.endTime.split(':').map(Number);
  return startHour * 60 + startMin < endHour * 60 + endMin;
}, {
  message: 'Start time must be before end time',
  path: ['endTime'],
});

const weeklyAvailabilitySchema = z.object({
  dayOfWeek: z.enum(['MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY', 'SUNDAY']),
  startTime: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Format must be HH:MM'),
  endTime: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Format must be HH:MM'),
  slotDurationMinutes: z.coerce.number().int().min(15).max(120),
}).refine((data) => {
  const [startHour, startMin] = data.startTime.split(':').map(Number);
  const [endHour, endMin] = data.endTime.split(':').map(Number);
  return startHour * 60 + startMin < endHour * 60 + endMin;
}, {
  message: 'Start time must be before end time',
  path: ['endTime'],
});

export const AvailabilityPage: React.FC = () => {
  const [slots, setSlots] = useState<AvailabilitySlot[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [actionSuccess, setActionSuccess] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const fetchSlots = async () => {
    setIsLoading(true);
    try {
      const data = await doctorApi.getAvailability();
      setSlots(data);
    } catch (err) {
      setSlots([]);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchSlots();
  }, []);

  const {
    register: registerSingle,
    handleSubmit: handleSingleSubmit,
    reset: resetSingle,
    formState: { errors: singleErrors, isSubmitting: singleSubmitting },
  } = useForm({
    resolver: zodResolver(singleSlotSchema),
    defaultValues: {
      date: new Date().toISOString().split('T')[0],
      startTime: '09:00',
      endTime: '09:30',
    },
  });

  const {
    register: registerWeekly,
    handleSubmit: handleWeeklySubmit,
    reset: resetWeekly,
    formState: { errors: weeklyErrors, isSubmitting: weeklySubmitting },
  } = useForm({
    resolver: zodResolver(weeklyAvailabilitySchema),
    defaultValues: {
      dayOfWeek: 'MONDAY',
      startTime: '09:00',
      endTime: '12:00',
      slotDurationMinutes: 30,
    },
  });

  const onSingleSubmit = async (data: any) => {
    setActionSuccess(null);
    setActionError(null);
    try {
      const startTime = new Date(`${data.date}T${data.startTime}:00`).toISOString();
      const endTime = new Date(`${data.date}T${data.endTime}:00`).toISOString();

      await doctorApi.createSlot({
        startTime,
        endTime,
        status: 'AVAILABLE',
      });

      setActionSuccess('Time slot created successfully.');
      resetSingle();
      fetchSlots();
    } catch (err: any) {
      const msg = err.response?.data?.message ?? 'Failed to create time slot. Check for overlaps.';
      setActionError(msg);
    }
  };

  const onWeeklySubmit = async (data: any) => {
    setActionSuccess(null);
    setActionError(null);
    try {
      const res = await doctorApi.createWeeklyAvailability({
        dayOfWeek: data.dayOfWeek,
        startTime: data.startTime,
        endTime: data.endTime,
        slotDurationMinutes: data.slotDurationMinutes,
      });

      setActionSuccess(res.message);
      resetWeekly();
      fetchSlots();
    } catch (err: any) {
      const msg = err.response?.data?.message ?? 'Failed to generate weekly recurring schedule.';
      setActionError(msg);
    }
  };

  const handleDeleteSlot = async (slotId: string) => {
    setActionSuccess(null);
    setActionError(null);
    try {
      await doctorApi.deleteSlot(slotId);
      setActionSuccess('Slot removed successfully.');
      fetchSlots();
    } catch (err: any) {
      const msg = err.response?.data?.message ?? 'Failed to delete slot.';
      setActionError(msg);
    }
  };

  const handleToggleBlock = async (slot: AvailabilitySlot) => {
    setActionSuccess(null);
    setActionError(null);
    const newStatus = slot.status === 'BLOCKED' ? 'AVAILABLE' : 'BLOCKED';
    try {
      await doctorApi.updateSlot(slot.id, { status: newStatus });
      setActionSuccess(`Slot marked as ${newStatus.toLowerCase()}.`);
      fetchSlots();
    } catch (err: any) {
      const msg = err.response?.data?.message ?? 'Failed to toggle status.';
      setActionError(msg);
    }
  };

  const getStatusBadgeVariant = (status: string) => {
    switch (status) {
      case 'BOOKED':
        return 'success';
      case 'BLOCKED':
        return 'danger';
      case 'RESERVED':
        return 'warning';
      default:
        return 'primary';
    }
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Top Header */}
        <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm flex items-center space-x-3.5">
          <div className="p-3 bg-brand-50 text-brand-600 rounded-xl">
            <CalendarDays className="h-6 w-6" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-slate-900">Availability Calendars</h2>
            <p className="text-slate-500 text-xs mt-0.5">
              Generate recurring weekly slots, add single date exceptions, or block holiday ranges.
            </p>
          </div>
        </div>

        {/* Success/Error Alerts */}
        {actionSuccess && <Alert type="success" message={actionSuccess} />}
        {actionError && <Alert type="error" message={actionError} />}

        {/* Workspace grids */}
        <div className="grid grid-cols-1 xl:grid-cols-3 gap-6 items-start">
          
          {/* Creators sidebar (1/3 width) */}
          <div className="xl:col-span-1 space-y-6">
            {/* Recurring scheduler card */}
            <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm space-y-4">
              <h3 className="text-sm font-bold text-slate-800 border-b pb-3.5 flex items-center space-x-1.5">
                <Sparkles className="h-4.5 w-4.5 text-brand-600" />
                <span>Weekly Recurring Slots</span>
              </h3>
              
              <form onSubmit={handleWeeklySubmit(onWeeklySubmit)} className="space-y-4">
                <FormField label="Weekday" id="dayOfWeek" error={weeklyErrors.dayOfWeek?.message} required>
                  <select
                    id="dayOfWeek"
                    className="appearance-none block w-full px-3 py-2 border border-slate-300 rounded-md shadow-sm bg-white focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-brand-500 sm:text-xs text-slate-700 font-medium"
                    {...registerWeekly('dayOfWeek')}
                  >
                    <option value="MONDAY">Monday</option>
                    <option value="TUESDAY">Tuesday</option>
                    <option value="WEDNESDAY">Wednesday</option>
                    <option value="THURSDAY">Thursday</option>
                    <option value="FRIDAY">Friday</option>
                    <option value="SATURDAY">Saturday</option>
                    <option value="SUNDAY">Sunday</option>
                  </select>
                </FormField>

                <div className="grid grid-cols-2 gap-3">
                  <FormField label="Start Hour" id="startWeekly" error={weeklyErrors.startTime?.message} required>
                    <Input id="startWeekly" type="text" placeholder="09:00" error={!!weeklyErrors.startTime} {...registerWeekly('startTime')} />
                  </FormField>
                  <FormField label="End Hour" id="endWeekly" error={weeklyErrors.endTime?.message} required>
                    <Input id="endWeekly" type="text" placeholder="17:00" error={!!weeklyErrors.endTime} {...registerWeekly('endTime')} />
                  </FormField>
                </div>

                <FormField label="Slot Duration (Minutes)" id="slotDurationMinutes" error={weeklyErrors.slotDurationMinutes?.message} required>
                  <select
                    id="slotDurationMinutes"
                    className="appearance-none block w-full px-3 py-2 border border-slate-300 rounded-md shadow-sm bg-white focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-brand-500 sm:text-xs text-slate-700 font-medium"
                    {...registerWeekly('slotDurationMinutes')}
                  >
                    <option value="15">15 minutes</option>
                    <option value="30">30 minutes</option>
                    <option value="45">45 minutes</option>
                    <option value="60">60 minutes</option>
                  </select>
                </FormField>

                <div className="pt-2">
                  <Button type="submit" variant="primary" className="w-full text-xs py-2.5" isLoading={weeklySubmitting}>
                    Generate Weekly Recurring Slots
                  </Button>
                </div>
              </form>
            </div>

            {/* Single slot custom creator */}
            <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm space-y-4">
              <h3 className="text-sm font-bold text-slate-800 border-b pb-3.5 flex items-center space-x-1.5">
                <PlusCircle className="h-4.5 w-4.5 text-brand-600" />
                <span>Single Custom Slot</span>
              </h3>

              <form onSubmit={handleSingleSubmit(onSingleSubmit)} className="space-y-4">
                <FormField label="Date" id="date" error={singleErrors.date?.message} required>
                  <Input id="date" type="date" error={!!singleErrors.date} {...registerSingle('date')} />
                </FormField>

                <div className="grid grid-cols-2 gap-3">
                  <FormField label="Start Hour" id="startSingle" error={singleErrors.startTime?.message} required>
                    <Input id="startSingle" type="text" placeholder="09:00" error={!!singleErrors.startTime} {...registerSingle('startTime')} />
                  </FormField>
                  <FormField label="End Hour" id="endSingle" error={singleErrors.endTime?.message} required>
                    <Input id="endSingle" type="text" placeholder="09:30" error={!!singleErrors.endTime} {...registerSingle('endTime')} />
                  </FormField>
                </div>

                <div className="pt-2">
                  <Button type="submit" variant="outline" className="w-full text-xs py-2.5" isLoading={singleSubmitting}>
                    Add Single Custom Slot
                  </Button>
                </div>
              </form>
            </div>
          </div>

          {/* Main Slots Listings (2/3 width) */}
          <div className="xl:col-span-2 bg-white p-6 rounded-xl border border-slate-200 shadow-sm space-y-6">
            <div className="flex items-center justify-between border-b pb-3.5">
              <h3 className="text-base font-bold text-slate-800">Generated Scheduling Slots</h3>
              <button
                onClick={fetchSlots}
                className="p-1 text-slate-400 hover:text-brand-600 transition-colors"
                title="Refresh Calendar"
              >
                <RefreshCw className="h-4.5 w-4.5" />
              </button>
            </div>

            {isLoading ? (
              <div className="space-y-3">
                {[...Array(5)].map((_, idx) => (
                  <div key={idx} className="h-14 bg-slate-50 border rounded-lg animate-pulse" />
                ))}
              </div>
            ) : slots.length === 0 ? (
              <div className="text-center py-16 bg-slate-50 rounded-xl border border-dashed text-slate-400 flex flex-col items-center justify-center space-y-3">
                <CalendarDays className="h-10 w-10 text-slate-300" />
                <div>
                  <p className="text-sm font-bold text-slate-700">No slots generated yet</p>
                  <p className="text-xs text-slate-400 mt-1 max-w-sm">
                    Configure the weekly recurring form or manual slot form on the left to initialize booking options.
                  </p>
                </div>
              </div>
            ) : (
              <div className="overflow-x-auto border rounded-xl border-slate-200 max-h-[500px]">
                <table className="min-w-full divide-y divide-slate-200 text-sm">
                  <thead className="bg-slate-50 text-slate-500 font-bold uppercase tracking-wider text-[10px]">
                    <tr>
                      <th className="px-6 py-3 text-left">Date</th>
                      <th className="px-6 py-3 text-left">Time Interval</th>
                      <th className="px-6 py-3 text-left">Status</th>
                      <th className="px-6 py-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-slate-600 font-medium bg-white">
                    {slots.map((slot) => {
                      const dateStr = new Date(slot.startTime).toLocaleDateString([], {
                        weekday: 'short',
                        month: 'short',
                        day: 'numeric',
                      });
                      const startStr = new Date(slot.startTime).toLocaleTimeString([], {
                        hour: '2-digit',
                        minute: '2-digit',
                      });
                      const endStr = new Date(slot.endTime).toLocaleTimeString([], {
                        hour: '2-digit',
                        minute: '2-digit',
                      });

                      const isBooked = slot.status === 'BOOKED';

                      return (
                        <tr key={slot.id} className="hover:bg-slate-50/50 transition-colors">
                          <td className="px-6 py-3.5 whitespace-nowrap font-bold text-slate-700">
                            {dateStr}
                          </td>
                          <td className="px-6 py-3.5 whitespace-nowrap text-slate-500">
                            {startStr} - {endStr}
                          </td>
                          <td className="px-6 py-3.5 whitespace-nowrap">
                            <Badge variant={getStatusBadgeVariant(slot.status)}>
                              {slot.status}
                            </Badge>
                          </td>
                          <td className="px-6 py-3.5 whitespace-nowrap text-right text-xs space-x-2">
                            <button
                              disabled={isBooked}
                              onClick={() => handleToggleBlock(slot)}
                              className={`p-1.5 border rounded-lg transition-all ${
                                slot.status === 'BLOCKED'
                                  ? 'bg-red-50 border-red-200 text-red-600 hover:bg-red-100/50'
                                  : 'bg-slate-50 border-slate-200 text-slate-500 hover:bg-slate-100/50'
                              } disabled:opacity-40 disabled:cursor-not-allowed`}
                              title={slot.status === 'BLOCKED' ? 'Unblock slot' : 'Block slot'}
                            >
                              <ToggleLeft className="h-4 w-4" />
                            </button>
                            <button
                              disabled={isBooked}
                              onClick={() => handleDeleteSlot(slot.id)}
                              className="p-1.5 border border-slate-200 rounded-lg bg-slate-50 text-slate-500 hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600 transition-all disabled:opacity-40 disabled:cursor-not-allowed"
                              title="Delete Slot"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
};
export default AvailabilityPage;
