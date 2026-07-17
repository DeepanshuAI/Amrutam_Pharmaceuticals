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
              <span className="h-10 w-10 flex items-center justify-center rounded-xl bg-brand-600 shadow-md">
                <svg className="h-6 w-6 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19.428 15.428a2 2 0 00-1.022-.547l-2.387-.477a6 6 0 00-3.86.517l-.318.158a6 6 0 01-3.86.517L6.05 15.21a2 2 0 00-1.806.547M8 4h8l-1 1v5.172a2 2 0 00.586 1.414l5 5c1.26 1.26.367 3.414-1.415 3.414H4.828c-1.782 0-2.674-2.154-1.414-3.414l5-5A2 2 0 009 9.172V5L8 4z" />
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
