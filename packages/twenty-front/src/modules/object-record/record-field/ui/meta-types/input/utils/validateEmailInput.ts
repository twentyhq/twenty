import { emailSchema } from 'twenty-shared/utils';

export const validateEmailInput = (input: string) => ({
  isValid: emailSchema.safeParse(input).success,
  errorMessage: '',
});
