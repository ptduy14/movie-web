import { useEffect } from 'react';
import { useForm, SubmitHandler } from 'react-hook-form';
import { loginValidationSchema, LoginValidationSchemaType } from 'schemas/login-validation-schema';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'react-toastify';
import { useState } from 'react';
import LoadingSpinerBtn from '../loading/loading-spiner-btn';
import { useSelector } from 'react-redux';
import { useAuthModel } from '../context/auth-modal-context';
import { useAuth } from '../context/auth-conext';
import AuthServices from 'services/auth-services';
import { useTranslations } from 'next-intl';

export default function LoginForm({
  onSignUp,
  onForgot,
}: {
  onSignUp: () => void;
  onForgot: () => void;
}) {
  const t = useTranslations('auth.login');
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginValidationSchemaType>({ resolver: zodResolver(loginValidationSchema) });
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [isLoadingLoginWithGoogle, setIsLoadingLoginWithGoogle] = useState<boolean>(false);
  const { closeAuthModal } = useAuthModel();
  const { login, loginWithGoogle } = useAuth();

  const user = useSelector((state: any) => state.auth.user);

  const onSubmit: SubmitHandler<LoginValidationSchemaType> = async (data) => {
    setIsLoading(true);
    await login(data);
    setIsLoading(false);
  };

  const handleLoginWithGoogle = async () => {
    await loginWithGoogle();
  };

  useEffect(() => {
    if (user) {
      closeAuthModal();
      toast.success(t('successToast'));
    }
    setIsLoading(false);
  }, [user]);

  return (
    <>
      <h2 className="text-center text-white text-lg font-semibold mb-6">{t('title')}</h2>
      {/* Form */}
      <form onSubmit={handleSubmit(onSubmit)}>
        {/* Email Input */}
        <div className="mb-2">
          <label htmlFor="email" className="block text-gray-300 mb-1">
            {t('email')}
          </label>
          <input
            type="text"
            id="email"
            className={`w-full p-2 border ${errors.email ? 'border-red-500' : 'border-slate-600'} 
                       bg-black text-white focus:outline-none focus:ring-2 
                       ${errors.email ? 'focus:ring-red-500' : 'focus:ring-[#e20913]'} rounded`}
            {...register('email')}
          />
          {errors.email && <p className="text-red-500 text-sm mt-1">{errors.email.message}</p>}
        </div>
        {/* Password Input */}
        <div className="mb-6">
          <label htmlFor="password" className="block text-gray-300 mb-1">
            {t('password')}
          </label>
          <input
            type="password"
            id="password"
            className={`w-full p-2 border ${
              errors.password ? 'border-red-500' : 'border-slate-600'
            } 
                       bg-black text-white focus:outline-none focus:ring-2 
                       ${errors.password ? 'focus:ring-red-500' : 'focus:ring-[#e20913]'} rounded`}
            {...register('password')}
          />
          {errors.password && (
            <p className="text-red-500 text-sm mt-1">{errors.password.message}</p>
          )}
          <div className="mt-2 text-right">
            <button
              type="button"
              className="text-sm text-gray-300 underline hover:text-white"
              onClick={onForgot}
            >
              {t('forgot')}
            </button>
          </div>
        </div>
        {/* Submit Button */}
        <div className="flex justify-center mb-2">
          <button
            type="submit"
            className="bg-[#e20913] text-white rounded p-2 w-full hover:bg-red-600 transition duration-200"
            disabled={isLoading || isLoadingLoginWithGoogle}
          >
            {isLoading ? <LoadingSpinerBtn /> : t('submit')}
          </button>
        </div>
      </form>
      {/* Google Login Option */}
      <button
        disabled={isLoadingLoginWithGoogle || isLoading}
        type="button"
        className="bg-gray-800 text-white rounded p-2 w-full hover:bg-gray-700 transition duration-200"
        onClick={handleLoginWithGoogle}
      >
        {isLoadingLoginWithGoogle ? <LoadingSpinerBtn /> : t('google')}
      </button>
      <div className="text-center mt-6">
        {t('noAccount')}{' '}
        <span
          className="underline text-[#e20913] font-bold cursor-pointer"
          onClick={onSignUp}
        >
          {t('signupLink')}
        </span>
      </div>
    </>
  );
}
