import { TwoFactorAuthenticationProvisioningComponentInstanceContext } from '@/auth/states/contexts/TwoFactorAuthenticationProvisioningComponentInstanceContext';
import { createAtomComponentState } from '@/ui/utilities/state/jotai/utils/createAtomComponentState';

export const twoFactorAuthenticationProvisioningUriComponentState =
  createAtomComponentState<string | null>({
    key: 'twoFactorAuthenticationProvisioningUriComponentState',
    defaultValue: null,
    componentInstanceContext:
      TwoFactorAuthenticationProvisioningComponentInstanceContext,
  });
