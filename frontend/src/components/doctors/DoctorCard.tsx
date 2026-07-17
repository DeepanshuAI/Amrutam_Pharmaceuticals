import React from 'react';
import { Link } from 'react-router-dom';
import { Avatar } from '../ui/Avatar.js';
import { Badge } from '../ui/Badge.js';
import { Star, MapPin, Languages } from 'lucide-react';
import type { DoctorProfile } from '../../api/doctor.api.js';

interface DoctorCardProps {
  doctor: DoctorProfile;
}

export const DoctorCard: React.FC<DoctorCardProps> = ({ doctor }) => {
  const firstName = doctor.user?.profile?.firstName || '';
  const lastName = doctor.user?.profile?.lastName || '';
  const image = doctor.user?.profile?.profileImage;

  return (
    <div className="bg-white rounded-xl border border-slate-200 hover:border-brand-200 hover:shadow-md transition-all duration-200 p-5 flex flex-col justify-between space-y-4">
      <div className="flex items-start space-x-4">
        <Avatar src={image} firstName={firstName} lastName={lastName} size="lg" className="flex-shrink-0" />
        <div className="space-y-1">
          <div className="flex items-center space-x-2">
            <h3 className="text-base font-bold text-slate-800">
              Dr. {firstName} {lastName}
            </h3>
            {doctor.verified && (
              <span className="h-4 w-4 bg-blue-500 text-white rounded-full flex items-center justify-center text-[9px] font-bold shadow-sm" title="Verified Professional">
                ✓
              </span>
            )}
          </div>
          <p className="text-xs font-semibold text-brand-600 uppercase tracking-wider">
            {doctor.specialization}
          </p>
          <p className="text-xs text-slate-400 font-medium">
            {doctor.qualifications}
          </p>
          
          <div className="flex items-center space-x-1.5 pt-1">
            <Star className="h-4.5 w-4.5 fill-amber-400 stroke-amber-400" />
            <span className="text-sm font-bold text-slate-700">{doctor.averageRating.toFixed(1)}</span>
            <span className="text-xs text-slate-400">({doctor.totalReviews} reviews)</span>
          </div>
        </div>
      </div>

      <div className="border-t border-slate-100 pt-3 space-y-2 text-sm text-slate-500 font-medium">
        <div className="flex items-center space-x-2">
          <MapPin className="h-4 w-4 text-slate-400" />
          <span>{doctor.clinicName || 'Amrutam Telemedicine Clinic'}</span>
        </div>
        <div className="flex items-center space-x-2">
          <Languages className="h-4 w-4 text-slate-400" />
          <span>{doctor.languages.join(', ')}</span>
        </div>
        <div className="flex items-center justify-between pt-1">
          <Badge variant="primary">{doctor.consultationMode}</Badge>
          <span className="text-slate-400 text-xs">
            Fee:{' '}
            <span className="text-slate-800 font-bold text-sm">
              ₹{doctor.consultationFee}
            </span>
          </span>
        </div>
      </div>

      <div className="pt-2 flex items-center space-x-2.5">
        <Link
          to={`/doctors/${doctor.id}`}
          className="flex-1 text-center py-2 px-3 border border-brand-200 text-brand-700 text-xs font-semibold rounded-lg bg-brand-50/50 hover:bg-brand-50 transition-colors"
        >
          View Profile
        </Link>
        <Link
          to={`/doctors/${doctor.id}`}
          className="flex-1 text-center py-2 px-3 bg-brand-600 text-white text-xs font-semibold rounded-lg shadow-sm hover:bg-brand-700 transition-colors"
        >
          Book Consultation
        </Link>
      </div>
    </div>
  );
};
export default DoctorCard;
