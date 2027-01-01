import {
  PermissionFlagType,
  ShareableMetadataName,
} from '~/generated-metadata/graphql';

export const SHARE_PERMISSION_FLAG_BY_METADATA_NAME: Record<
  ShareableMetadataName,
  PermissionFlagType
> = {
  [ShareableMetadataName.WORKFLOW]: PermissionFlagType.WORKFLOW_SHARE,
  [ShareableMetadataName.AGENT]: PermissionFlagType.AGENT_SHARE,
  [ShareableMetadataName.VIEW]: PermissionFlagType.VIEW_SHARE,
  [ShareableMetadataName.PAGE_LAYOUT]: PermissionFlagType.PAGE_SHARE,
};
