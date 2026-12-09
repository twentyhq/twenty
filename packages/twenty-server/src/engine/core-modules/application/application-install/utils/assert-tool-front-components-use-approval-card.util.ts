import { msg } from '@lingui/core/macro';
import {
  formatToolFrontComponentWithoutApprovalCard,
  getToolFrontComponentsWithoutApprovalCard,
  type Manifest,
} from 'twenty-shared/application';
import { isNonEmptyArray } from 'twenty-shared/utils';

import {
  ApplicationException,
  ApplicationExceptionCode,
} from 'src/engine/core-modules/application/application.exception';

export const assertToolFrontComponentsUseApprovalCardOrThrow = ({
  manifest,
}: {
  manifest: Pick<Manifest, 'logicFunctions' | 'frontComponents'>;
}): void => {
  const violations = getToolFrontComponentsWithoutApprovalCard({ manifest });

  if (!isNonEmptyArray(violations)) {
    return;
  }

  throw new ApplicationException(
    violations.map(formatToolFrontComponentWithoutApprovalCard).join('\n'),
    ApplicationExceptionCode.INVALID_INPUT,
    {
      userFriendlyMessage: msg`This app answers tool approvals without the standard approval card, so it cannot be installed.`,
    },
  );
};
