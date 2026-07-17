import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Link } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth.js';
import { AuthLayout } from '../../layouts/AuthLayout.js';
import { FormField } from '../../components/ui/FormField.js';
import { Input } from '../../components/ui/Input.js';
import { Button } from '../../components/ui/Button.js';
import { Alert } from '../../components/ui/Alert.js';

const registerFormSchema = z.object({
  firstName: z.string().min(1, 'First name is required').max(50),
  lastName: z.string().min(1, 'Last name is required').max(50),
  email: z.string().email('Please enter a valid email address').toLowerCase().trim(),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .regex(/[A-Z]/, 'Must contain at least one uppercase letter')
    .regex(/[a-z]/, 'Must contain at least one lowercase letter')
    .regex(/[0-9]/, 'Must contain at least one number')
    .regex(/[^A-Za-z0-9]/, 'Must contain at least one special character'),
  role: z.enum(['PATIENT', 'DOCTOR']),
});

type RegisterFormValues = z.infer<typeof registerFormSchema>;

export const RegisterPage: React.FC = () => {
  const { register: signup } = useAuth();
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<RegisterFormValues>({
    resolver: zodResolver(registerFormSchema),
    defaultValues: {
      firstName: '',
      lastName: '',
      email: '',
      password: '',
      role: 'PATIENT',
    },
  });

  const onSubmit = async (data: RegisterFormValues) => {
    setServerError(null);
    try {
      await signup(data);
    } catch (err: any) {
      const msg = err.response?.data?.message ?? 'Failed to register account. Please try again.';
      setServerError(msg);
    }
  };

  return (
    <AuthLayout>
      <div>
        <h2 className="text-2xl font-bold tracking-tight text-slate-900">
          Create a new account
        </h2>
        <p className="mt-2 text-sm text-slate-600">
          Or{' '}
          <Link to="/login" className="font-semibold text-brand-600 hover:text-brand-500">
            sign in to your existing account
          </Link>
        </p>
      </div>

      <div className="mt-8">
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
          {serverError && <Alert type="error" message={serverError} />}

          <div className="grid grid-cols-2 gap-4">
            <FormField label="First Name" id="firstName" error={errors.firstName?.message} required>
              <Input
                id="firstName"
                type="text"
                error={!!errors.firstName}
                {...register('firstName')}
              />
            </FormField>

            <FormField label="Last Name" id="lastName" error={errors.lastName?.message} required>
              <Input
                id="lastName"
                type="text"
                error={!!errors.lastName}
                {...register('lastName')}
              />
            </FormField>
          </div>

          <FormField label="Email address" id="email" error={errors.email?.message} required>
            <Input
              id="email"
              type="email"
              autoComplete="email"
              error={!!errors.email}
              {...register('email')}
            />
          </FormField>

          <FormField label="Password" id="password" error={errors.password?.message} required>
            <Input
              id="password"
              type="password"
              autoComplete="new-password"
              error={!!errors.password}
              {...register('password')}
            />
          </FormField>

          <FormField label="Account Type" id="role" error={errors.role?.message} required>
            <select
              id="role"
              className="appearance-none block w-full px-3 py-2 border border-slate-300 rounded-md shadow-sm bg-white focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-brand-500 sm:text-sm text-slate-700"
              {...register('role')}
            >
              <option value="PATIENT">Patient (Book Appointments)</option>
              <option value="DOCTOR">Doctor (Provide Consultations)</option>
            </select>
          </FormField>

          <div>
            <Button type="submit" variant="primary" className="w-full" isLoading={isSubmitting}>
              Register Account
            </Button>
          </div>
        </form>
      </div>
    </AuthLayout>
  );
};
export default RegisterPage;
