import { type AllMetadataName } from 'twenty-shared/metadata';

import { VIEW_CHILD_METADATA_NAMES } from 'src/engine/metadata-modules/view/constants/view-child-metadata-names.constant';

export const getMetadataEventParentName = (
  metadataName: AllMetadataName,
): 'view' | 'workflow' | undefined => {
  if (VIEW_CHILD_METADATA_NAMES.includes(metadataName)) {
    return 'view';
  }

  return metadataName === 'workflowVersion' ? 'workflow' : undefined;
};
