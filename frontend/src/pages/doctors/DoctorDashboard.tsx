import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useAuth } from '../../hooks/useAuth.js';
import { doctorApi } from '../../api/doctor.api.js';
import { DashboardLayout } from '../../layouts/DashboardLayout.js';
import { FormField } from '../../components/ui/FormField.js';
import { Input } from '../../components/ui/Input.js';
import { Button } from '../../components/ui/Button.js';
import { Alert } from '../../components/ui/Alert.js';
import { Stethoscope, ShieldAlert, ShieldCheck, Heart, Star, Sparkles } from 'lucide-react';

const doctorProfileSchema = z.object({
  specialization: z.string().min(1, 'Specialization is required').max(100),
  qualifications: z.string().min(1, 'Qualifications are required').max(200),
  yearsOfExperience: z.coerce.number().int().min(0, 'Experience must be a positive integer'),
  consultationFee: z.coerce.number().min(0, 'Consultation fee must be a positive number'),
  biography: z.string().max(1000).optional().default(''),
  clinicName: z.string().max(100).optional().default(''),
  consultationMode: z.enum(['VIDEO', 'IN_PERSON', 'CHAT']),
  languages: z.string().min(1, 'Please enter at least one language'),
});

export const DoctorDashboard: React.FC = () => {
  const { user, refreshUser } = useAuth();
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const docProfile = user?.doctor;

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(doctorProfileSchema),
    defaultValues: {
      specialization: docProfile?.specialization ?? '',
      qualifications: docProfile?.qualifications ?? '',
      yearsOfExperience: docProfile?.yearsOfExperience ?? 0,
      consultationFee: docProfile?.consultationFee ?? 300,
      biography: docProfile?.biography ?? '',
      clinicName: docProfile?.clinicName ?? '',
      consultationMode: (docProfile?.consultationMode as any) ?? 'VIDEO',
      languages: docProfile?.languages?.join(', ') ?? 'English',
    },
  });

  const onSubmit = async (data: any) => {
    setSuccessMsg(null);
    setErrorMsg(null);
    try {
      // Split languages by comma
      const languagesArray = data.languages
        .split(',')
        .map((l: string) => l.trim())
        .filter((l: string) => l.length > 0);

      await doctorApi.updateProfile({
        specialization: data.specialization,
        qualifications: data.qualifications,
        yearsOfExperience: data.yearsOfExperience,
        consultationFee: data.consultationFee,
        biography: data.biography || undefined,
        clinicName: data.clinicName || undefined,
        consultationMode: data.consultationMode,
        languages: languagesArray,
      });

      await refreshUser();
      setSuccessMsg('Doctor professional profile updated successfully.');
    } catch (err: any) {
      const msg = err.response?.data?.message ?? 'Failed to update professional details.';
      setErrorMsg(msg);
    }
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Banner Header */}
        <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center space-x-3.5">
            <div className="p-3 bg-brand-50 text-brand-600 rounded-xl">
              <Stethoscope className="h-6 w-6" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-slate-900">Professional Console</h2>
              <p className="text-slate-500 text-xs mt-0.5">
                Manage your specialization credentials, consultation configurations, and rates.
              </p>
            </div>
          </div>
          <div>
            {docProfile?.verified ? (
              <div className="flex items-center space-x-1.5 text-emerald-600 bg-emerald-50 px-3 py-1.5 rounded-lg border border-emerald-200 text-xs font-semibold">
                <ShieldCheck className="h-4 w-4" />
                <span>Verified Specialist</span>
              </div>
            ) : (
              <div className="flex items-center space-x-1.5 text-amber-600 bg-amber-50 px-3 py-1.5 rounded-lg border border-amber-200 text-xs font-semibold">
                <ShieldAlert className="h-4 w-4" />
                <span>Verification Pending</span>
              </div>
            )}
          </div>
        </div>

        {/* Verification Alert Banner */}
        {docProfile && !docProfile.verified && (
          <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 flex items-start space-x-3 text-amber-800 text-sm leading-5">
            <ShieldAlert className="h-5 w-5 text-amber-500 flex-shrink-0 mt-0.5" />
            <div className="space-y-1">
              <p className="font-bold">Important: Verification Pending</p>
              <p className="text-xs text-amber-700 font-medium">
                Your profile is awaiting admin approval. You can still set up your availability calendars, but your doctor card will not be visible in public search catalogs to patients until verified.
              </p>
            </div>
          </div>
        )}

        {/* Grid panel */}
        <div className="grid grid-cols-1 xl:grid-cols-3 gap-6 items-start">
          {/* Main profile update form (2/3 width) */}
          <div className="xl:col-span-2 bg-white p-6 rounded-xl border border-slate-200 shadow-sm space-y-6">
            <h3 className="text-base font-bold text-slate-800 border-b pb-3.5 flex items-center space-x-2">
              <Sparkles className="h-4.5 w-4.5 text-brand-600" />
              <span>Specialty Qualifications</span>
            </h3>

            <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
              {successMsg && <Alert type="success" message={successMsg} />}
              {errorMsg && <Alert type="error" message={errorMsg} />}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <FormField label="Medical Specialization" id="specialization" error={errors.specialization?.message} required>
                  <Input
                    id="specialization"
                    placeholder="e.g. Cardiology, Ayurveda, General Medicine"
                    error={!!errors.specialization}
                    {...register('specialization')}
                  />
                </FormField>

                <FormField label="Qualifications / Degree" id="qualifications" error={errors.qualifications?.message} required>
                  <Input
                    id="qualifications"
                    placeholder="e.g. MBBS, MD, BAMS"
                    error={!!errors.qualifications}
                    {...register('qualifications')}
                  />
                </FormField>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <FormField label="Years of Experience" id="yearsOfExperience" error={errors.yearsOfExperience?.message} required>
                  <Input
                    id="yearsOfExperience"
                    type="number"
                    error={!!errors.yearsOfExperience}
                    {...register('yearsOfExperience')}
                  />
                </FormField>

                <FormField label="Consultation Fee (INR)" id="consultationFee" error={errors.consultationFee?.message} required>
                  <Input
                    id="consultationFee"
                    type="number"
                    error={!!errors.consultationFee}
                    {...register('consultationFee')}
                  />
                </FormField>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <FormField label="Consultation Mode" id="consultationMode" error={errors.consultationMode?.message} required>
                  <select
                    id="consultationMode"
                    className="appearance-none block w-full px-3 py-2 border border-slate-300 rounded-md shadow-sm bg-white focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-brand-500 sm:text-sm text-slate-700 font-medium"
                    {...register('consultationMode')}
                  >
                    <option value="VIDEO">Video Consultation</option>
                    <option value="IN_PERSON">In-Clinic Consultation</option>
                    <option value="CHAT">Chat Consultation</option>
                  </select>
                </FormField>

                <FormField label="Clinic Name" id="clinicName" error={errors.clinicName?.message}>
                  <Input
                    id="clinicName"
                    placeholder="e.g. Amrutam Wellness Center"
                    error={!!errors.clinicName}
                    {...register('clinicName')}
                  />
                </FormField>
              </div>

              <FormField label="Spoken Languages (comma separated)" id="languages" error={errors.languages?.message} required>
                <Input
                  id="languages"
                  placeholder="e.g. English, Hindi, Tamil"
                  error={!!errors.languages}
                  {...register('languages')}
                />
              </FormField>

              <FormField label="Biography / Specialty Details" id="biography" error={errors.biography?.message}>
                <textarea
                  id="biography"
                  rows={5}
                  placeholder="Share a short bio summarizing your medical experience and healthcare approach..."
                  className="appearance-none block w-full px-3 py-2 border border-slate-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-brand-500 sm:text-sm text-slate-800 font-medium"
                  {...register('biography')}
                />
              </FormField>

              <div className="flex justify-end pt-3">
                <Button type="submit" variant="primary" className="px-6" isLoading={isSubmitting}>
                  Save Credentials
                </Button>
              </div>
            </form>
          </div>

          {/* Right review summaries (1/3 width) */}
          <div className="space-y-6">
            {/* Ratings Overview */}
            <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm space-y-4">
              <h3 className="text-base font-bold text-slate-800 border-b pb-3.5 flex items-center space-x-2">
                <Star className="h-4.5 w-4.5 text-brand-600" />
                <span>Reviews & Performance</span>
              </h3>
              
              <div className="flex flex-col items-center justify-center py-6 text-center space-y-2.5">
                <div className="text-4xl font-extrabold text-slate-800">
                  {docProfile?.averageRating.toFixed(1) ?? '0.0'}
                </div>
                <div className="flex items-center space-x-1">
                  {[...Array(5)].map((_, index) => {
                    const ratingValue = docProfile?.averageRating ?? 0;
                    return (
                      <Star
                        key={index}
                        className={`h-5 w-5 ${
                          index < Math.round(ratingValue)
                            ? 'fill-amber-400 stroke-amber-400'
                            : 'text-slate-200 stroke-slate-200'
                        }`}
                      />
                    );
                  })}
                </div>
                <p className="text-xs text-slate-400 font-semibold tracking-wide">
                  Total Reviews: {docProfile?.totalReviews ?? 0} patients
                </p>
              </div>
            </div>

            {/* Quick availability link card */}
            <div className="bg-slate-900 text-white p-6 rounded-xl border border-slate-800 shadow-sm space-y-4 relative overflow-hidden">
              <div className="absolute top-0 right-0 p-6 bg-slate-800 rounded-bl-3xl opacity-10" />
              <div className="relative z-10 space-y-3">
                <h4 className="text-base font-bold flex items-center space-x-2">
                  <Heart className="h-4.5 w-4.5 text-rose-500 fill-rose-500" />
                  <span>Configure Calendars</span>
                </h4>
                <p className="text-xs text-slate-400 font-medium leading-relaxed">
                  Provide time intervals and dates so patients can book digital consultations directly with you.
                </p>
                <div className="pt-2">
                  <a
                    href="/doctor/availability"
                    className="inline-block w-full text-center py-2 px-4 bg-brand-600 hover:bg-brand-700 text-white text-xs font-bold rounded-lg shadow-sm transition-colors"
                  >
                    Set Availability Slots
                  </a>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
};
export default DoctorDashboard;
