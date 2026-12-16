import { type ValidationRuleFormValues } from '@/validation-rules/types/ValidationRuleFormValues';

export type ValidationRuleFormError = {
  field: keyof ValidationRuleFormValues;
  message: string;
};
