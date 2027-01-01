import { type AccessLimit } from 'src/engine/core-modules/auth/types/access-limit.schema';

export const getAuthContextLimits = ({
  limits = [],
}: {
  type: string;
  limits?: AccessLimit[];
}): AccessLimit[] => limits;
