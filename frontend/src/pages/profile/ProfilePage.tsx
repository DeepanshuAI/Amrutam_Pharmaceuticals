import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useAuth } from '../../hooks/useAuth.js';
import { DashboardLayout } from '../../layouts/DashboardLayout.js';
import { FormField } from '../../components/ui/FormField.js';
import { Input } from '../../components/ui/Input.js';
import { Button } from '../../components/ui/Button.js';
import { Alert } from '../../components/ui/Alert.js';
import { Avatar } from '../../components/ui/Avatar.js';
import { authApi } from '../../api/auth.api.js';
import { userApi } from '../../api/user.api.js';

// Profile Form Schema
const profileSchema = z.object({
  firstName: z.string().min(1, 'First name is required').max(50),
  lastName: z.string().min(1, 'Last name is required').max(50),
  phoneNumber: z.string().max(20).optional().default(''),
  gender: z.enum(['MALE', 'FEMALE', 'OTHER', 'PREFER_NOT_TO_SAY']),
  dateOfBirth: z.string().optional().default(''),
  address: z.string().max(200).optional().default(''),
  city: z.string().max(100).optional().default(''),
  state: z.string().max(100).optional().default(''),
  country: z.string().max(100).optional().default(''),
  postalCode: z.string().max(20).optional().default(''),
  bio: z.string().max(500).optional().default(''),
});


// Password Form Schema
const passwordSchema = z.object({
  currentPassword: z.string().min(1, 'Current password is required'),
  newPassword: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .regex(/[A-Z]/, 'Must contain at least one uppercase letter')
    .regex(/[a-z]/, 'Must contain at least one lowercase letter')
    .regex(/[0-9]/, 'Must contain at least one number')
    .regex(/[^A-Za-z0-9]/, 'Must contain at least one special character'),
  confirmPassword: z.string().min(1, 'Please confirm your password'),
}).refine((data) => data.newPassword === data.confirmPassword, {
  message: 'Passwords do not match',
  path: ['confirmPassword'],
});


export const ProfilePage: React.FC = () => {
  const { user, refreshUser } = useAuth();
  const [profileMsg, setProfileMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [passwordMsg, setPasswordMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Format DOB for HTML date input
  const formatDOB = (dobStr?: string | null) => {
    if (!dobStr) return '';
    try {
      return new Date(dobStr).toISOString().split('T')[0];
    } catch {
      return '';
    }
  };

  const {
    register: registerProfile,
    handleSubmit: handleProfileSubmit,
    formState: { errors: profileErrors, isSubmitting: profileSubmitting },
  } = useForm({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      firstName: user?.profile?.firstName ?? '',
      lastName: user?.profile?.lastName ?? '',
      phoneNumber: user?.profile?.phoneNumber ?? '',
      gender: (user?.profile?.gender as any) ?? 'PREFER_NOT_TO_SAY',
      dateOfBirth: formatDOB(user?.profile?.dateOfBirth),
      address: user?.profile?.address ?? '',
      city: user?.profile?.city ?? '',
      state: user?.profile?.state ?? '',
      country: user?.profile?.country ?? '',
      postalCode: user?.profile?.postalCode ?? '',
      bio: user?.profile?.bio ?? '',
    },
  });

  const {
    register: registerPassword,
    handleSubmit: handlePasswordSubmit,
    reset: resetPasswordForm,
    formState: { errors: passwordErrors, isSubmitting: passwordSubmitting },
  } = useForm({
    resolver: zodResolver(passwordSchema),
    defaultValues: {
      currentPassword: '',
      newPassword: '',
      confirmPassword: '',
    },
  });

  const onProfileSubmit = async (data: any) => {
    setProfileMsg(null);
    try {
      // Build ISO string if DOB is selected
      const dateOfBirth = data.dateOfBirth ? new Date(data.dateOfBirth).toISOString() : null;
      
      await userApi.updateProfile({
        firstName: data.firstName,
        lastName: data.lastName,
        phoneNumber: data.phoneNumber || null as any,
        gender: data.gender || null as any,
        dateOfBirth: dateOfBirth || null as any,
        address: data.address || null as any,
        city: data.city || null as any,
        state: data.state || null as any,
        country: data.country || null as any,
        postalCode: data.postalCode || null as any,
        bio: data.bio || null as any,
      });

      await refreshUser();
      setProfileMsg({ type: 'success', text: 'Profile details updated successfully.' });
    } catch (err: any) {
      const msg = err.response?.data?.message ?? 'Failed to update profile details.';
      setProfileMsg({ type: 'error', text: msg });
    }
  };

  const onPasswordSubmit = async (data: any) => {
    setPasswordMsg(null);
    try {
      await authApi.changePassword({
        currentPassword: data.currentPassword,
        newPassword: data.newPassword,
        confirmPassword: data.confirmPassword,
      });
      setPasswordMsg({ type: 'success', text: 'Password updated successfully. All other sessions have been logged out.' });
      resetPasswordForm();
    } catch (err: any) {
      const msg = err.response?.data?.message ?? 'Failed to update password.';
      setPasswordMsg({ type: 'error', text: msg });
    }
  };

  return (
    <DashboardLayout>
      <div className="space-y-8">
        <div className="flex items-center space-x-4">
          <Avatar
            src={user?.profile?.profileImage}
            firstName={user?.profile?.firstName}
            lastName={user?.profile?.lastName}
            size="lg"
          />
          <div>
            <h2 className="text-xl font-bold text-slate-900">
              Account Profile Setting
            </h2>
            <p className="text-slate-500 text-sm mt-0.5">
              Update your account details and password options.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 xl:grid-cols-3 gap-8">
          {/* Profile Form (2/3 columns) */}
          <div className="xl:col-span-2 bg-white p-6 rounded-xl border border-slate-200 shadow-sm space-y-6">
            <h3 className="text-base font-bold text-slate-800 border-b pb-3">Personal Information</h3>
            
            <form onSubmit={handleProfileSubmit(onProfileSubmit)} className="space-y-6">
              {profileMsg && <Alert type={profileMsg.type} message={profileMsg.text} />}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <FormField label="First Name" id="firstName" error={profileErrors.firstName?.message} required>
                  <Input id="firstName" type="text" error={!!profileErrors.firstName} {...registerProfile('firstName')} />
                </FormField>

                <FormField label="Last Name" id="lastName" error={profileErrors.lastName?.message} required>
                  <Input id="lastName" type="text" error={!!profileErrors.lastName} {...registerProfile('lastName')} />
                </FormField>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <FormField label="Phone Number" id="phoneNumber" error={profileErrors.phoneNumber?.message}>
                  <Input id="phoneNumber" type="text" error={!!profileErrors.phoneNumber} {...registerProfile('phoneNumber')} />
                </FormField>

                <FormField label="Gender" id="gender" error={profileErrors.gender?.message}>
                  <select
                    id="gender"
                    className="appearance-none block w-full px-3 py-2 border border-slate-300 rounded-md shadow-sm bg-white focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-brand-500 sm:text-sm text-slate-700 font-medium"
                    {...registerProfile('gender')}
                  >
                    <option value="MALE">Male</option>
                    <option value="FEMALE">Female</option>
                    <option value="OTHER">Other</option>
                    <option value="PREFER_NOT_TO_SAY">Prefer not to say</option>
                  </select>
                </FormField>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <FormField label="Date of Birth" id="dateOfBirth" error={profileErrors.dateOfBirth?.message}>
                  <Input id="dateOfBirth" type="date" error={!!profileErrors.dateOfBirth} {...registerProfile('dateOfBirth')} />
                </FormField>

                <FormField label="Address" id="address" error={profileErrors.address?.message}>
                  <Input id="address" type="text" error={!!profileErrors.address} {...registerProfile('address')} />
                </FormField>
              </div>

              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <FormField label="City" id="city" error={profileErrors.city?.message}>
                  <Input id="city" type="text" error={!!profileErrors.city} {...registerProfile('city')} />
                </FormField>

                <FormField label="State" id="state" error={profileErrors.state?.message}>
                  <Input id="state" type="text" error={!!profileErrors.state} {...registerProfile('state')} />
                </FormField>

                <FormField label="Country" id="country" error={profileErrors.country?.message}>
                  <Input id="country" type="text" error={!!profileErrors.country} {...registerProfile('country')} />
                </FormField>

                <FormField label="Postal Code" id="postalCode" error={profileErrors.postalCode?.message}>
                  <Input id="postalCode" type="text" error={!!profileErrors.postalCode} {...registerProfile('postalCode')} />
                </FormField>
              </div>

              <FormField label="Biography" id="bio" error={profileErrors.bio?.message}>
                <textarea
                  id="bio"
                  rows={4}
                  className="appearance-none block w-full px-3 py-2 border border-slate-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-brand-500 sm:text-sm text-slate-800"
                  {...registerProfile('bio')}
                />
              </FormField>

              <div className="flex justify-end pt-3">
                <Button type="submit" variant="primary" isLoading={profileSubmitting}>
                  Save Changes
                </Button>
              </div>
            </form>
          </div>

          {/* Password Form (1/3 columns) */}
          <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm space-y-6">
            <h3 className="text-base font-bold text-slate-800 border-b pb-3">Update Password</h3>

            <form onSubmit={handlePasswordSubmit(onPasswordSubmit)} className="space-y-6">
              {passwordMsg && <Alert type={passwordMsg.type} message={passwordMsg.text} />}

              <FormField label="Current Password" id="currentPassword" error={passwordErrors.currentPassword?.message} required>
                <Input
                  id="currentPassword"
                  type="password"
                  error={!!passwordErrors.currentPassword}
                  {...registerPassword('currentPassword')}
                />
              </FormField>

              <FormField label="New Password" id="newPassword" error={passwordErrors.newPassword?.message} required>
                <Input
                  id="newPassword"
                  type="password"
                  error={!!passwordErrors.newPassword}
                  {...registerPassword('newPassword')}
                />
              </FormField>

              <FormField label="Confirm New Password" id="confirmPassword" error={passwordErrors.confirmPassword?.message} required>
                <Input
                  id="confirmPassword"
                  type="password"
                  error={!!passwordErrors.confirmPassword}
                  {...registerPassword('confirmPassword')}
                />
              </FormField>

              <div className="pt-3">
                <Button type="submit" variant="primary" className="w-full" isLoading={passwordSubmitting}>
                  Update Password
                </Button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
};
export default ProfilePage;
