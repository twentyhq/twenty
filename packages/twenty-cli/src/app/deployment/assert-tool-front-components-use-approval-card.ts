import { isArray } from '@sniptt/guards';
import {
  formatToolFrontComponentWithoutApprovalCard,
  getToolFrontComponentsWithoutApprovalCard,
  type Manifest,
} from 'twenty-shared/application';
import { isNonEmptyArray } from 'twenty-shared/utils';

import { type ToolingBuild } from '@/app/types/tooling-result.type';
import { CliError } from '@/output/cli-error';

const hasToolManifests = (
  manifest: ToolingBuild['manifest'],
): manifest is Pick<Manifest, 'logicFunctions' | 'frontComponents'> =>
  isArray(manifest.logicFunctions) && isArray(manifest.frontComponents);

export const assertToolFrontComponentsUseApprovalCardOrThrow = ({
  build,
}: {
  build: Pick<ToolingBuild, 'manifest' | 'application'>;
}): void => {
  const violations = hasToolManifests(build.manifest)
    ? getToolFrontComponentsWithoutApprovalCard({ manifest: build.manifest })
    : [];

  if (!isNonEmptyArray(violations)) {
    return;
  }

  throw new CliError({
    code: 'INVALID_INPUT',
    message: `${build.application.displayName} has tool front components that cannot answer an approval:\n${violations.map((violation) => `- ${formatToolFrontComponentWithoutApprovalCard(violation)}`).join('\n')}`,
    hint: "In each tool's front component, call useToolCallApproval() from twenty-sdk/front-component and render an ApprovalCard from twenty-ui/components/feedback.",
  });
};
