import { updateFeatureFlag } from 'test/integration/metadata/suites/utils/update-feature-flag.util';
import { FeatureFlagKey } from 'twenty-shared/types';

export const setApplicationGrantApprovalEnabled = (value: boolean) =>
  updateFeatureFlag({
    featureFlag: FeatureFlagKey.IS_APPLICATION_GRANT_APPROVAL_ENABLED,
    value,
    expectToFail: false,
  });
