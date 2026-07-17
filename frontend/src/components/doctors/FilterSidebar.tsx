import React from 'react';
import { Search, Filter, RefreshCw } from 'lucide-react';
import type { DoctorSearchQuery } from '../../api/doctor.api.js';

interface FilterSidebarProps {
  filters: DoctorSearchQuery;
  onChange: (filters: DoctorSearchQuery) => void;
  onClear: () => void;
}

export const FilterSidebar: React.FC<FilterSidebarProps> = ({
  filters,
  onChange,
  onClear,
}) => {
  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value, type } = e.target;
    
    let parsedValue: any = value;
    if (type === 'checkbox') {
      parsedValue = (e.target as HTMLInputElement).checked;
    } else if (name === 'experienceMin' || name === 'feeMax' || name === 'ratingMin') {
      parsedValue = value ? Number(value) : undefined;
    }

    onChange({
      ...filters,
      [name]: parsedValue === '' ? undefined : parsedValue,
      page: 1, // Reset page on filter edit
    });
  };

  const specializations = [
    'General Physician',
    'Cardiology',
    'Dermatology',
    'Pediatrics',
    'Orthopedics',
    'Gynecology',
    'Psychiatry',
    'Ayurveda',
  ];

  const modes = [
    { value: 'VIDEO', label: 'Video Consultation' },
    { value: 'IN_PERSON', label: 'In-Clinic Consultation' },
    { value: 'CHAT', label: 'Chat Consultation' },
  ];

  const languages = ['English', 'Hindi', 'Tamil', 'Bengali', 'Sanskrit'];

  return (
    <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm space-y-6">
      <div className="flex items-center justify-between border-b pb-3.5">
        <div className="flex items-center space-x-2">
          <Filter className="h-4.5 w-4.5 text-brand-600" />
          <h3 className="text-sm font-bold text-slate-800">Filter Matches</h3>
        </div>
        <button
          onClick={onClear}
          className="text-xs font-semibold text-slate-400 hover:text-brand-600 flex items-center space-x-1 transition-colors"
        >
          <RefreshCw className="h-3 w-3" />
          <span>Reset Filters</span>
        </button>
      </div>

      {/* Name Query */}
      <div className="space-y-1.5">
        <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider">Search Name</label>
        <div className="relative">
          <Search className="absolute left-3 top-2.5 h-4.5 w-4.5 text-slate-400" />
          <input
            type="text"
            name="name"
            placeholder="Search Dr..."
            value={filters.name || ''}
            onChange={handleInputChange}
            className="w-full bg-slate-50 pl-9 pr-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-500 focus:bg-white text-slate-700"
          />
        </div>
      </div>

      {/* Specialization */}
      <div className="space-y-1.5">
        <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider">Specialty</label>
        <select
          name="specialization"
          value={filters.specialization || ''}
          onChange={handleInputChange}
          className="w-full bg-slate-50 px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-500 focus:bg-white text-slate-700 font-medium"
        >
          <option value="">All Specializations</option>
          {specializations.map((spec) => (
            <option key={spec} value={spec}>
              {spec}
            </option>
          ))}
        </select>
      </div>

      {/* Consultation Mode */}
      <div className="space-y-1.5">
        <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider">Consultation Mode</label>
        <select
          name="mode"
          value={filters.mode || ''}
          onChange={handleInputChange}
          className="w-full bg-slate-50 px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-500 focus:bg-white text-slate-700 font-medium"
        >
          <option value="">All Modes</option>
          {modes.map((m) => (
            <option key={m.value} value={m.value}>
              {m.label}
            </option>
          ))}
        </select>
      </div>

      {/* Consultation Fee */}
      <div className="space-y-1.5">
        <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider">
          Max Consultation Fee: {filters.feeMax ? `₹${filters.feeMax}` : 'All'}
        </label>
        <input
          type="range"
          name="feeMax"
          min="100"
          max="2000"
          step="50"
          value={filters.feeMax || 2000}
          onChange={handleInputChange}
          className="w-full h-1.5 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-brand-600"
        />
        <div className="flex justify-between text-[10px] text-slate-400 font-bold">
          <span>₹100</span>
          <span>₹2000</span>
        </div>
      </div>

      {/* Experience Years */}
      <div className="space-y-1.5">
        <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider">Min Experience</label>
        <select
          name="experienceMin"
          value={filters.experienceMin || ''}
          onChange={handleInputChange}
          className="w-full bg-slate-50 px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-500 focus:bg-white text-slate-700 font-medium"
        >
          <option value="">Any Experience</option>
          <option value="1">1+ Years</option>
          <option value="3">3+ Years</option>
          <option value="5">5+ Years</option>
          <option value="10">10+ Years</option>
        </select>
      </div>

      {/* Language */}
      <div className="space-y-1.5">
        <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider">Language</label>
        <select
          name="language"
          value={filters.language || ''}
          onChange={handleInputChange}
          className="w-full bg-slate-50 px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-500 focus:bg-white text-slate-700 font-medium"
        >
          <option value="">All Languages</option>
          {languages.map((l) => (
            <option key={l} value={l}>
              {l}
            </option>
          ))}
        </select>
      </div>

      {/* Availability Today */}
      <div className="flex items-center space-x-2.5 pt-2 border-t">
        <input
          type="checkbox"
          name="todayOnly"
          id="todayOnly"
          checked={!!filters.todayOnly}
          onChange={handleInputChange}
          className="h-4.5 w-4.5 rounded border-slate-300 text-brand-600 focus:ring-brand-500 accent-brand-600"
        />
        <label htmlFor="todayOnly" className="text-sm font-semibold text-slate-600 cursor-pointer">
          Available Today
        </label>
      </div>
    </div>
  );
};
export default FilterSidebar;
