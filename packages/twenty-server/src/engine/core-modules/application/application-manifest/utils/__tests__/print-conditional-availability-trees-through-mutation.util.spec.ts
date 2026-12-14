import { type ConditionalEvaluationNode } from 'twenty-shared/conditional-evaluation';
import { NavigationMenuItemType } from 'twenty-shared/types';

import { printConditionalAvailabilityTreesThroughMutation } from 'src/engine/core-modules/application/application-manifest/utils/print-conditional-availability-trees-through-mutation.util';
import { createEmptyAllFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/constant/create-empty-all-flat-entity-maps.constant';

describe('printConditionalAvailabilityTreesThroughMutation', () => {
  it('should keep the tree of a rule that reads a deleted field', () => {
    const conditionalAvailability: ConditionalEvaluationNode = {
      type: 'FIELD',
      record: 'currentRecord',
      fieldUniversalIdentifier: 'deleted-field',
    };
    const navigationMenuItem = {
      universalIdentifier: 'docs-link',
      type: NavigationMenuItemType.LINK,
      position: 0,
      conditionalAvailability,
    };

    printConditionalAvailabilityTreesThroughMutation({
      manifestToMutate: {
        navigationMenuItems: [navigationMenuItem],
      },
      allFlatEntityMaps: createEmptyAllFlatEntityMaps(),
    });

    expect(navigationMenuItem.conditionalAvailability).toBe(
      conditionalAvailability,
    );
  });
});
