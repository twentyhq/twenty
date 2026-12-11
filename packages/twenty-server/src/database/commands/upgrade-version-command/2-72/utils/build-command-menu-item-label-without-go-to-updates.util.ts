import { TWENTY_STANDARD_APPLICATION_UNIVERSAL_IDENTIFIER } from 'twenty-shared/application';
import { isDefined } from 'twenty-shared/utils';

import { EngineComponentKey } from 'src/engine/metadata-modules/command-menu-item/enums/engine-component-key.enum';
import { type FlatCommandMenuItem } from 'src/engine/metadata-modules/flat-command-menu-item/types/flat-command-menu-item.type';

const GO_TO_PREFIX = 'Go to ';

const FORMER_OBJECT_NAVIGATION_LABEL = 'Go to {objectLabelPlural}';

const FORMER_STANDARD_GO_TO_LABEL_BY_UNIVERSAL_IDENTIFIER: Record<
  string,
  string
> = {
  'e04acd97-dc5a-42d4-98b9-615cd7289488': 'Go to Workflows',
  'd4e9a36b-00df-46e0-ac40-e10ee08975da': 'Go to Agents',
  'ef9aba44-0068-453e-930a-f8c182af18ee': 'Go to Settings',
  'bceb0328-c018-48ba-80d8-a1a97dc0a8ba': 'Go to Experience',
  '447a65cc-8535-408e-9c48-db24affb7530': 'Go to Apps preferences',
  'ad68e516-96ea-455a-a838-c59788e88c23': 'Go to General',
  '9302bfeb-f6cd-4858-ab5b-5f70f4d358c4': 'Go to Data Model',
  'fb4d9f1b-5b13-49d9-8353-80041719d411': 'Go to Members',
  '4050f307-c592-4c9f-ad91-89cde330fbf7': 'Go to Roles',
  '2d071684-fb5e-4222-b560-4c7ab2597fb4': 'Go to Domains',
  'f46a0fb9-14e9-4d48-801d-c33bdd543f74': 'Go to Billing',
  'ed2c2fde-1e7a-4a42-ba63-221eaa7c9759': 'Go to Developers',
  '44db6d7a-79ac-485e-b3da-da8776bd7777': 'Go to Apps',
  '3eaec228-809d-452d-b5ef-7b777398c538': 'Go to AI',
  '358e69b2-0789-44e2-add7-bdef68413be8': 'Go to Security',
  'dd22798b-fca6-42af-ba3b-0d48f263afbd': 'Go to Admin Panel',
  '5d1ba354-0090-4a42-9a43-601461b26068': 'Go to Community',
};

const isFormerStandardGoToLabel = (
  commandMenuItem: Pick<
    FlatCommandMenuItem,
    'applicationUniversalIdentifier' | 'universalIdentifier' | 'label'
  >,
): boolean =>
  commandMenuItem.applicationUniversalIdentifier ===
    TWENTY_STANDARD_APPLICATION_UNIVERSAL_IDENTIFIER &&
  FORMER_STANDARD_GO_TO_LABEL_BY_UNIVERSAL_IDENTIFIER[
    commandMenuItem.universalIdentifier
  ] === commandMenuItem.label;

const isFormerObjectNavigationLabel = (
  commandMenuItem: Pick<
    FlatCommandMenuItem,
    'engineComponentKey' | 'navigationTargetObjectMetadataId' | 'label'
  >,
): boolean =>
  commandMenuItem.engineComponentKey === EngineComponentKey.NAVIGATION &&
  isDefined(commandMenuItem.navigationTargetObjectMetadataId) &&
  commandMenuItem.label === FORMER_OBJECT_NAVIGATION_LABEL;

export const buildCommandMenuItemLabelWithoutGoToUpdates = ({
  commandMenuItems,
  now,
}: {
  commandMenuItems: FlatCommandMenuItem[];
  now: string;
}): FlatCommandMenuItem[] =>
  commandMenuItems
    .filter(
      (commandMenuItem) =>
        isFormerStandardGoToLabel(commandMenuItem) ||
        isFormerObjectNavigationLabel(commandMenuItem),
    )
    .map((commandMenuItem) => ({
      ...commandMenuItem,
      label: commandMenuItem.label.slice(GO_TO_PREFIX.length),
      updatedAt: now,
    }));
