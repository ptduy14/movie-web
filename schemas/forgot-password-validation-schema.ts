import { z } from 'zod';

export const forgotPasswordValidationSchema = z.object({
  email: z.string().trim().email(),
});

export type ForgotPasswordValidationSchemaType = z.infer<typeof forgotPasswordValidationSchema>;
