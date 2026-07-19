import React from 'react';
import { Link } from 'react-router-dom';

interface AuthLayoutProps {
  children: React.ReactNode;
}

export const AuthLayout: React.FC<AuthLayoutProps> = ({ children }) => {
  return (
    <div className="min-h-dvh flex bg-slate-50">
      {/* Form Container */}
      <div className="flex-1 flex flex-col justify-center py-12 px-4 sm:px-6 lg:flex-none lg:px-20 xl:px-24">
        <div className="mx-auto w-full max-w-sm lg:w-96">
          <div className="mb-8">
            <Link to="/" className="inline-flex items-center space-x-2">
              <span className="h-10 w-10 flex items-center justify-center rounded-xl bg-emerald-600 shadow-md">
                <svg className="h-6 w-6 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" fill="currentColor" fillOpacity="0.2" />
                  <path d="M12 8v8M8 12h8" strokeWidth="2.5" />
                </svg>
              </span>
              <span className="text-xl font-bold text-slate-800 tracking-tight">Amrutam</span>
            </Link>
          </div>
          {children}
        </div>
      </div>

      {/* Decorative Brand Section */}
      <div className="hidden lg:block relative flex-1 bg-brand-700 text-white overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-brand-600 to-brand-800 opacity-90" />
        <div className="absolute inset-0 bg-[radial-gradient(#22c55e_1px,transparent_1px)] [background-size:16px_16px] opacity-20" />
        <div className="relative h-full flex flex-col justify-between p-16 z-10">
          <div className="space-y-4 max-w-lg mt-24">
            <h2 className="text-4xl font-extrabold tracking-tight leading-tight">
              Leading the Future of Digital Healthcare
            </h2>
            <p className="text-lg text-brand-100 font-light">
              Connect with top-rated medical experts in minutes. Consult securely, obtain digital prescriptions, and manage your health information all in one place.
            </p>
          </div>
          <div className="text-sm font-light text-brand-200">
            © {new Date().getFullYear()} Amrutam Telemedicine Platform. All rights reserved.
          </div>
        </div>
      </div>
    </div>
  );
};
