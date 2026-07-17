import React, { useState, useEffect } from 'react';
import { doctorApi, type DoctorProfile, type DoctorSearchQuery } from '../../api/doctor.api.js';
import { DoctorCard } from '../../components/doctors/DoctorCard.js';
import { FilterSidebar } from '../../components/doctors/FilterSidebar.js';
import { Skeleton } from '../../components/ui/Skeleton.js';
import { DashboardLayout } from '../../layouts/DashboardLayout.js';
import { ChevronLeft, ChevronRight, UserRoundCheck } from 'lucide-react';

export const DoctorDirectory: React.FC = () => {
  const [doctors, setDoctors] = useState<DoctorProfile[]>([]);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  
  const [filters, setFilters] = useState<DoctorSearchQuery>({
    page: 1,
    limit: 6,
    sortBy: 'rating',
    sortOrder: 'desc',
  });

  const fetchDoctors = async () => {
    setIsLoading(true);
    try {
      const res = await doctorApi.searchDoctors(filters);
      setDoctors(res.doctors);
      setTotalPages(res.pagination.totalPages || 1);
      setTotalCount(res.pagination.total || 0);
    } catch (err) {
      setDoctors([]);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchDoctors();
  }, [filters]);

  const handleClearFilters = () => {
    setFilters({
      page: 1,
      limit: 6,
      sortBy: 'rating',
      sortOrder: 'desc',
    });
  };

  const handlePageChange = (newPage: number) => {
    if (newPage >= 1 && newPage <= totalPages) {
      setFilters({ ...filters, page: newPage });
    }
  };

  const handleSortChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const value = e.target.value as any;
    setFilters({
      ...filters,
      sortBy: value,
      sortOrder: 'desc',
    });
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Banner Header */}
        <div className="bg-gradient-to-r from-brand-600 to-brand-700 p-6 sm:p-8 rounded-xl text-white shadow-sm relative overflow-hidden">
          <div className="absolute inset-0 bg-[radial-gradient(#ffffff_1px,transparent_1px)] [background-size:16px_16px] opacity-10" />
          <div className="relative z-10 space-y-2 max-w-xl">
            <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight">Find Medical Experts</h2>
            <p className="text-sm text-brand-100 font-medium">
              Consult with verified doctors across diverse specialties. Book secure video, in-clinic, or chat sessions instantaneously.
            </p>
          </div>
        </div>

        {/* Directory Workspace */}
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 items-start">
          {/* Left Filter Column */}
          <div className="lg:col-span-1">
            <FilterSidebar
              filters={filters}
              onChange={setFilters}
              onClear={handleClearFilters}
            />
          </div>

          {/* Right Cards List Column */}
          <div className="lg:col-span-3 space-y-6">
            {/* Sorting Header */}
            <div className="bg-white px-5 py-3.5 rounded-xl border border-slate-200 shadow-sm flex flex-col sm:flex-row items-center justify-between gap-4">
              <span className="text-sm font-semibold text-slate-500">
                Found {totalCount} verified practitioners
              </span>
              <div className="flex items-center space-x-2">
                <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Sort by</span>
                <select
                  value={filters.sortBy || 'rating'}
                  onChange={handleSortChange}
                  className="bg-slate-50 border border-slate-200 text-slate-700 text-xs font-bold rounded-lg px-2.5 py-1.5 focus:outline-none focus:ring-2 focus:ring-brand-500 focus:bg-white"
                >
                  <option value="rating">Rating: High to Low</option>
                  <option value="experience">Experience: High to Low</option>
                  <option value="fee">Fees: Low to High</option>
                  <option value="reviews">Total Reviews</option>
                </select>
              </div>
            </div>

            {/* List Results */}
            {isLoading ? (
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
                {[...Array(6)].map((_, idx) => (
                  <div key={idx} className="bg-white border rounded-xl p-5 space-y-4 shadow-sm">
                    <div className="flex space-x-4">
                      <Skeleton variant="circle" className="h-12 w-12 flex-shrink-0" />
                      <div className="space-y-2 flex-1">
                        <Skeleton className="h-4 w-3/4" />
                        <Skeleton className="h-3 w-1/2" />
                      </div>
                    </div>
                    <Skeleton className="h-16 w-full" />
                    <Skeleton className="h-8 w-full" />
                  </div>
                ))}
              </div>
            ) : doctors.length === 0 ? (
              <div className="bg-white border border-slate-200 rounded-xl p-12 text-center flex flex-col items-center justify-center space-y-4 shadow-sm">
                <div className="h-16 w-16 bg-slate-50 rounded-full flex items-center justify-center text-slate-400">
                  <UserRoundCheck className="h-8 w-8" />
                </div>
                <div className="space-y-1">
                  <h3 className="text-base font-bold text-slate-800">No matching doctors found</h3>
                  <p className="text-xs text-slate-400 max-w-sm">
                    Try broadening your specialization filter, adjusting the consultation fee range, or clearing current search terms.
                  </p>
                </div>
                <button
                  onClick={handleClearFilters}
                  className="py-2 px-4 bg-brand-600 hover:bg-brand-700 text-white text-xs font-bold rounded-lg shadow-sm transition-colors"
                >
                  Clear All Filters
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
                {doctors.map((doctor) => (
                  <DoctorCard key={doctor.id} doctor={doctor} />
                ))}
              </div>
            )}

            {/* Pagination Controls */}
            {totalPages > 1 && (
              <div className="flex justify-center items-center space-x-2 pt-2">
                <button
                  disabled={filters.page === 1}
                  onClick={() => handlePageChange((filters.page || 1) - 1)}
                  className="p-2 border border-slate-200 rounded-lg bg-white text-slate-500 hover:text-slate-700 disabled:opacity-50 disabled:cursor-not-allowed hover:bg-slate-50 transition-all"
                >
                  <ChevronLeft className="h-5 w-5" />
                </button>
                <span className="text-xs font-bold text-slate-500">
                  Page {filters.page} of {totalPages}
                </span>
                <button
                  disabled={filters.page === totalPages}
                  onClick={() => handlePageChange((filters.page || 1) + 1)}
                  className="p-2 border border-slate-200 rounded-lg bg-white text-slate-500 hover:text-slate-700 disabled:opacity-50 disabled:cursor-not-allowed hover:bg-slate-50 transition-all"
                >
                  <ChevronRight className="h-5 w-5" />
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
};
export default DoctorDirectory;
