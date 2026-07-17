import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Link } from 'react-router-dom';
import { authApi } from '../../api/auth.api.js';
import { AuthLayout } from '../../layouts/AuthLayout.js';
import { FormField } from '../../components/ui/FormField.js';
import { Input } from '../../components/ui/Input.js';
import { Button } from '../../components/ui/Button.js';
import { Alert } from '../../components/ui/Alert.js';

const forgotPasswordSchema = z.object({
  email: z.string().email('Please enter a valid email address').toLowerCase().trim(),
});

type ForgotPasswordValues = z.infer<typeof forgotPasswordSchema>;

export const ForgotPasswordPage: React.FC = () => {
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ForgotPasswordValues>({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: {
      email: '',
    },
  });

  const onSubmit = async (data: ForgotPasswordValues) => {
    setSuccessMsg(null);
    setServerError(null);
    try {
      const res = await authApi.forgotPassword(data.email);
      setSuccessMsg(res.message);
    } catch (err: any) {
      const msg = err.response?.data?.message ?? 'Failed to send reset link. Please try again.';
      setServerError(msg);
    }
  };

  return (
    <AuthLayout>
      <div>
        <h2 className="text-2xl font-bold tracking-tight text-slate-900">
          Reset your password
        </h2>
        <p className="mt-2 text-sm text-slate-600">
          Enter your email address and we'll send you a recovery link.
        </p>
      </div>

      <div className="mt-8">
        {successMsg ? (
          <div className="space-y-4">
            <Alert type="success" message={successMsg} />
            <Link to="/login" className="block text-center text-sm font-semibold text-brand-600 hover:text-brand-500">
              Return to Sign In
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
            {serverError && <Alert type="error" message={serverError} />}

            <FormField label="Email address" id="email" error={errors.email?.message}>
              <Input
                id="email"
                type="email"
                autoComplete="email"
                error={!!errors.email}
                {...register('email')}
              />
            </FormField>

            <div className="space-y-4">
              <Button type="submit" variant="primary" className="w-full" isLoading={isSubmitting}>
                Send Password Reset Link
              </Button>
              <Link to="/login" className="block text-center text-sm font-semibold text-brand-600 hover:text-brand-500">
                Back to Sign In
              </Link>
            </div>
          </form>
        )}
      </div>
    </AuthLayout>
  );
};
export default ForgotPasswordPage;
