import { evalFromContext } from '@/utils/evalFromContext';
import { isPlainObject } from '@/utils/typeguard/isPlainObject';
import { parseVariablePath } from '@/workflow/utils/variable-path.util';

export const canRunReadVariable = (variable: string): boolean => {
  const context = parseVariablePath(variable).reduceRight<unknown>(
    (value, segment) => ({ [segment]: value }),
    true,
  );

  return (
    isPlainObject(context) &&
    evalFromContext(`{{${variable}}}`, context) === true
  );
};
