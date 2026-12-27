import { useState } from 'react';
import { SubmitHandler, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'react-toastify';
import { useLocale, useTranslations } from 'next-intl';
import {
  forgotPasswordValidationSchema,
  ForgotPasswordValidationSchemaType,
} from 'schemas/forgot-password-validation-schema';
import getFriendlyErrorMessage from 'utils/get-friendly-error-message';
import LoadingSpinerBtn from '../loading/loading-spiner-btn';
import { useAuth } from '../context/auth-conext';

export default function ForgotPasswordForm({ onBack }: { onBack: () => void }) {
  const t = useTranslations('auth.forgot');
  const tErr = useTranslations('errors');
  const locale = useLocale();
  const { sendPasswordReset } = useAuth();
  const [sentTo, setSentTo] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ForgotPasswordValidationSchemaType>({
    resolver: zodResolver(forgotPasswordValidationSchema),
  });

  const onSubmit: SubmitHandler<ForgotPasswordValidationSchemaType> = async ({ email }) => {
    try {
      await sendPasswordReset(email, locale);
      setSentTo(email);
    } catch (error: any) {
      toast.error(tErr(getFriendlyErrorMessage(error.code)));
    }
  };

  return (
    <>
      <h2 className="text-center text-white text-lg font-semibold mb-4">{t('title')}</h2>

      {sentTo ? (
        <p role="status" className="text-gray-300 leading-relaxed break-words">
          {t('sent', { email: sentTo })}
        </p>
      ) : (
        <form onSubmit={handleSubmit(onSubmit)} noValidate>
          <p className="text-gray-400 text-sm leading-relaxed mb-4">{t('intro')}</p>
          <label htmlFor="forgot-email" className="block text-gray-300 mb-1">
            {t('email')}
          </label>
          <input
            type="email"
            id="forgot-email"
            autoComplete="email"
            autoFocus
            aria-invalid={!!errors.email}
            className={`w-full p-2 border ${
              errors.email ? 'border-red-500' : 'border-slate-600'
            } bg-black text-white focus:outline-none focus:ring-2 ${
              errors.email ? 'focus:ring-red-500' : 'focus:ring-[#e20913]'
            } rounded`}
            {...register('email')}
          />
          {errors.email && <p className="text-red-500 text-sm mt-1">{tErr('invalidEmail')}</p>}
          <button
            type="submit"
            className="mt-6 bg-[#e20913] text-white rounded p-2 w-full hover:bg-red-600 transition duration-200"
            disabled={isSubmitting}
          >
            {isSubmitting ? <LoadingSpinerBtn /> : t('submit')}
          </button>
        </form>
      )}

      <div className="text-center mt-6">
        <button type="button" className="underline text-[#e20913] font-bold" onClick={onBack}>
          {t('back')}
        </button>
      </div>
    </>
  );
}
