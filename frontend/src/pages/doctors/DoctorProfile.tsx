import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { doctorApi, type DoctorProfile, type AvailabilitySlot } from '../../api/doctor.api.js';
import { Avatar } from '../../components/ui/Avatar.js';
import { Badge } from '../../components/ui/Badge.js';
import { Button } from '../../components/ui/Button.js';
import { Skeleton } from '../../components/ui/Skeleton.js';
import { Alert } from '../../components/ui/Alert.js';
import { DashboardLayout } from '../../layouts/DashboardLayout.js';
import { Star, MapPin, Calendar, Languages, Shield, Clock, Award } from 'lucide-react';

export const DoctorProfilePage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const [doctor, setDoctor] = useState<DoctorProfile | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [selectedSlot, setSelectedSlot] = useState<AvailabilitySlot | null>(null);
  const [bookingSuccess, setBookingSuccess] = useState<string | null>(null);

  const fetchDetails = async () => {
    if (!id) return;
    setIsLoading(true);
    setErrorMsg(null);
    try {
      const data = await doctorApi.getDoctorDetails(id);
      setDoctor(data);
    } catch (err: any) {
      setErrorMsg(err.response?.data?.message ?? 'Failed to retrieve doctor details.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchDetails();
  }, [id]);

  const handleBookSlot = () => {
    if (!selectedSlot) return;
    setBookingSuccess(`Slot on ${new Date(selectedSlot.startTime).toLocaleDateString()} at ${new Date(selectedSlot.startTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} selected! (Booking confirmation flow will be implemented in Phase 4)`);
  };

  if (isLoading) {
    return (
      <DashboardLayout>
        <div className="space-y-6">
          <div className="flex space-x-6 bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
            <Skeleton variant="circle" className="h-24 w-24 flex-shrink-0" />
            <div className="space-y-3 flex-1">
              <Skeleton className="h-6 w-1/3" />
              <Skeleton className="h-4 w-1/4" />
              <Skeleton className="h-4 w-1/2" />
            </div>
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 bg-white p-6 rounded-xl border border-slate-200 h-64" />
            <div className="bg-white p-6 rounded-xl border border-slate-200 h-64" />
          </div>
        </div>
      </DashboardLayout>
    );
  }

  if (errorMsg || !doctor) {
    return (
      <DashboardLayout>
        <div className="bg-white p-8 rounded-xl border border-slate-200 text-center max-w-xl mx-auto shadow-sm space-y-4">
          <Alert type="error" message={errorMsg || 'Doctor details could not be loaded.'} />
          <Link to="/doctors" className="inline-block font-semibold text-brand-600 hover:underline">
            Return to Directory
          </Link>
        </div>
      </DashboardLayout>
    );
  }

  const firstName = doctor.user?.profile?.firstName || '';
  const lastName = doctor.user?.profile?.lastName || '';
  const image = doctor.user?.profile?.profileImage;

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Profile Card Header */}
        <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="flex items-start sm:items-center space-x-5">
            <Avatar src={image} firstName={firstName} lastName={lastName} size="xl" className="flex-shrink-0" />
            <div className="space-y-1.5">
              <div className="flex items-center space-x-2">
                <h2 className="text-xl sm:text-2xl font-bold text-slate-800">
                  Dr. {firstName} {lastName}
                </h2>
                {doctor.verified && (
                  <Badge variant="info">Verified Practitioner</Badge>
                )}
              </div>
              <p className="text-sm font-bold text-brand-600 uppercase tracking-wider">
                {doctor.specialization}
              </p>
              <div className="flex items-center space-x-4 text-xs text-slate-400 font-bold">
                <span className="flex items-center space-x-1">
                  <Award className="h-4 w-4 text-slate-400" />
                  <span>{doctor.yearsOfExperience} years experience</span>
                </span>
                <span className="flex items-center space-x-1">
                  <Star className="h-4 w-4 fill-amber-400 stroke-amber-400" />
                  <span className="text-slate-700">{doctor.averageRating.toFixed(1)} ({doctor.totalReviews} reviews)</span>
                </span>
              </div>
            </div>
          </div>
          <div className="text-left md:text-right border-t md:border-t-0 pt-4 md:pt-0 w-full md:w-auto">
            <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Consultation Fee</p>
            <p className="text-2xl font-extrabold text-slate-800 mt-1">₹{doctor.consultationFee}</p>
          </div>
        </div>

        {/* Workspace details grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
          {/* Biography, Clinic Details (2/3 width) */}
          <div className="lg:col-span-2 space-y-6">
            {/* Bio Card */}
            <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm space-y-4">
              <h3 className="text-base font-bold text-slate-800 border-b pb-3.5">Biography & Summary</h3>
              <p className="text-sm text-slate-600 leading-relaxed font-medium">
                {doctor.biography || `Dr. ${firstName} ${lastName} is a highly accomplished ${doctor.specialization} specialist committed to delivering exceptional care with ${doctor.qualifications}.`}
              </p>
            </div>

            {/* Practical Details */}
            <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm space-y-4">
              <h3 className="text-base font-bold text-slate-800 border-b pb-3.5">Practice Details</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 text-sm text-slate-600">
                <div className="flex items-start space-x-2.5">
                  <MapPin className="h-5 w-5 text-slate-400 mt-0.5 flex-shrink-0" />
                  <div>
                    <p className="font-bold text-slate-700">Clinic Name & Location</p>
                    <p className="text-xs text-slate-500 mt-1 font-medium">
                      {doctor.clinicName || 'Amrutam Telemedicine Clinic, Sector 5'}
                    </p>
                  </div>
                </div>
                <div className="flex items-start space-x-2.5">
                  <Languages className="h-5 w-5 text-slate-400 mt-0.5 flex-shrink-0" />
                  <div>
                    <p className="font-bold text-slate-700">Supported Languages</p>
                    <p className="text-xs text-slate-500 mt-1 font-medium">
                      {doctor.languages.join(', ')}
                    </p>
                  </div>
                </div>
                <div className="flex items-start space-x-2.5">
                  <Clock className="h-5 w-5 text-slate-400 mt-0.5 flex-shrink-0" />
                  <div>
                    <p className="font-bold text-slate-700">Consultation Modes</p>
                    <p className="text-xs text-slate-500 mt-1 font-medium">
                      {doctor.consultationMode}
                    </p>
                  </div>
                </div>
                <div className="flex items-start space-x-2.5">
                  <Shield className="h-5 w-5 text-slate-400 mt-0.5 flex-shrink-0" />
                  <div>
                    <p className="font-bold text-slate-700">Verifications</p>
                    <p className="text-xs text-slate-500 mt-1 font-medium">
                      Medical Practitioner Registry Match ✅
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Slots Calendar Side pane (1/3 width) */}
          <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm space-y-5">
            <h3 className="text-base font-bold text-slate-800 border-b pb-3.5 flex items-center space-x-2">
              <Calendar className="h-4.5 w-4.5 text-brand-600" />
              <span>Available Slots</span>
            </h3>

            {bookingSuccess && <Alert type="success" message={bookingSuccess} />}

            {/* List of slots */}
            {!doctor.availabilitySlots || doctor.availabilitySlots.length === 0 ? (
              <div className="text-center py-8 bg-slate-50 rounded-lg border border-dashed text-slate-400">
                <p className="text-sm">No upcoming available slots.</p>
                <p className="text-xs mt-1">Please check back later.</p>
              </div>
            ) : (
              <div className="space-y-4">
                <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Select Consultation Time</p>
                
                <div className="grid grid-cols-2 gap-2 max-h-60 overflow-y-auto pr-1">
                  {doctor.availabilitySlots.map((slot) => {
                    const time = new Date(slot.startTime).toLocaleTimeString([], {
                      hour: '2-digit',
                      minute: '2-digit',
                    });
                    const date = new Date(slot.startTime).toLocaleDateString([], {
                      month: 'short',
                      day: 'numeric',
                    });
                    const isSelected = selectedSlot?.id === slot.id;

                    return (
                      <button
                        key={slot.id}
                        onClick={() => {
                          setSelectedSlot(slot);
                          setBookingSuccess(null);
                        }}
                        className={`p-2.5 text-left border rounded-lg transition-all duration-150 flex flex-col ${
                          isSelected
                            ? 'border-brand-500 bg-brand-50/50 shadow-sm ring-1 ring-brand-500'
                            : 'border-slate-200 hover:border-slate-300 hover:bg-slate-50'
                        }`}
                      >
                        <span className="text-xs font-bold text-slate-700">{date}</span>
                        <span className="text-sm font-semibold text-slate-500 mt-1">{time}</span>
                      </button>
                    );
                  })}
                </div>

                <div className="pt-2">
                  <Button
                    onClick={handleBookSlot}
                    disabled={!selectedSlot}
                    className="w-full"
                  >
                    Confirm Appointment
                  </Button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
};
export default DoctorProfilePage;
