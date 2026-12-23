import { type AccessLimit } from 'src/engine/core-modules/auth/types/access-limit.schema';

// Whatever acts on for this context, a function, a job or a token, must keep these
export const getAuthContextLimits = ({
  limits = [],
}: {
  type: string;
  limits?: AccessLimit[];
}): AccessLimit[] => limits;
