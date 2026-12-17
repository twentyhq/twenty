import { evalFromContext } from '@/utils/evalFromContext';
import { parseVariablePath } from '@/workflow/utils/variable-path.util';

export const canRunReadVariable = (variable: string): boolean => {
  const context = parseVariablePath(variable).reduceRight<unknown>(
    (value, segment) => ({ [segment]: value }),
    true,
  );

  return (
    evalFromContext(`{{${variable}}}`, context as Record<string, unknown>) ===
    true
  );
};
