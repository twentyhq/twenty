import {
  normalizePageLayoutTabManifest,
  type NormalizedPageLayoutTabManifest,
  type NormalizedPageLayoutWidgetManifest,
} from 'twenty-shared/application';

import { type WithConditionalAvailabilityTree } from 'src/engine/core-modules/application/application-manifest/types/with-conditional-availability-tree.type';

type PageLayoutTabManifestWithTrees = WithConditionalAvailabilityTree<
  Omit<NormalizedPageLayoutTabManifest, 'widgets'>
> & {
  widgets: WithConditionalAvailabilityTree<NormalizedPageLayoutWidgetManifest>[];
};

export const normalizePageLayoutTabManifestOrThrow = (
  args: Parameters<typeof normalizePageLayoutTabManifest>[0],
) => {
  const result = normalizePageLayoutTabManifest(args);

  if (result.status === 'fail') {
    throw new Error(result.errors.join('\n'));
  }

  return result.pageLayoutTab as PageLayoutTabManifestWithTrees;
};
