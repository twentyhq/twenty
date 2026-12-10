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
  // A package manifest is parsed JSON, so an older one can miss these lists
  const violations = getToolFrontComponentsWithoutApprovalCard({
    manifest: {
      logicFunctions: manifest.logicFunctions ?? [],
      frontComponents: manifest.frontComponents ?? [],
    },
  });

  if (!isNonEmptyArray(violations)) {
    return;
  }

  throw new ApplicationException(
    violations.map(formatToolFrontComponentWithoutApprovalCard).join('\n'),
    ApplicationExceptionCode.INVALID_INPUT,
    {
      userFriendlyMessage: msg`A tool card of this app cannot answer approvals, so the app cannot be installed.`,
    },
  );
};
