import { METADATA_SHARE_ACCESS_LEVELS } from '@/metadata-sharing/constants/MetadataShareAccessLevels';
import { type SharingAccessLevels } from '@/object-record/record-sharing/types/SharingAccessLevels';
import { MetadataShareAccessLevel } from '~/generated-metadata/graphql';

export const VIEW_SHARE_ACCESS_LEVELS: SharingAccessLevels<MetadataShareAccessLevel> =
  {
    ...METADATA_SHARE_ACCESS_LEVELS,
    options: METADATA_SHARE_ACCESS_LEVELS.options.filter(
      ({ value }) => value !== MetadataShareAccessLevel.RUNNER,
    ),
  };
