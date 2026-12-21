import { useCallback } from 'react';

import { affiliatePartnerNameState } from '@/auth/states/affiliatePartnerNameState';
import { billingCheckoutSessionState } from '@/auth/states/billingCheckoutSessionState';
import { serializeNonDefaultBillingCheckoutSession } from '@/auth/utils/serializeNonDefaultBillingCheckoutSession';
import { useOrigin } from '@/domain-manager/hooks/useOrigin';
import { getToastOptionsFromError } from '@/error-handler/utils/getToastOptionsFromError';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { useMutation } from '@apollo/client/react';
import { t } from '@lingui/core/macro';
import { useToast } from 'twenty-ui/components/feedback';
import { ResendEmailVerificationTokenDocument } from '~/generated-metadata/graphql';

export const useHandleResendEmailVerificationToken = () => {
  const { enqueueToast } = useToast();
  const [resendEmailVerificationToken, { loading }] = useMutation(
    ResendEmailVerificationTokenDocument,
  );
  const { origin } = useOrigin();
  const affiliatePartnerName = useAtomStateValue(
    affiliatePartnerNameState,
  )?.partner;
  const billingCheckoutSession = serializeNonDefaultBillingCheckoutSession(
    useAtomStateValue(billingCheckoutSessionState),
  );

  const handleResendEmailVerificationToken = useCallback(
    (email: string | null) => {
      return async () => {
        if (!email) {
          enqueueToast({ status: 'error', children: t`Invalid email` });
          return;
        }

        try {
          const { data } = await resendEmailVerificationToken({
            variables: {
              email,
              origin,
              affiliatePartnerName,
              billingCheckoutSession,
            },
          });

          if (data?.resendEmailVerificationToken?.success === true) {
            enqueueToast({
              status: 'success',
              children: t`Email verification link resent!`,
            });
          } else {
            enqueueToast({ status: 'error', children: t`An error occurred.` });
          }
        } catch (error) {
          enqueueToast(getToastOptionsFromError({ error }));
        }
      };
    },
    [
      enqueueToast,
      resendEmailVerificationToken,
      origin,
      affiliatePartnerName,
      billingCheckoutSession,
    ],
  );

  return { handleResendEmailVerificationToken, loading };
};
