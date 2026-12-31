import { msg } from '@lingui/core/macro';
import { IconEye, IconPencil, IconPlayerPlay } from 'twenty-ui/icon';

import { type SharingAccessLevels } from '@/object-record/record-sharing/types/SharingAccessLevels';
import { MetadataShareAccessLevel } from '~/generated-metadata/graphql';

export const METADATA_SHARE_ACCESS_LEVELS: SharingAccessLevels<MetadataShareAccessLevel> =
  {
    options: [
      {
        value: MetadataShareAccessLevel.VIEWER,
        label: msg`Viewer`,
        Icon: IconEye,
      },
      {
        value: MetadataShareAccessLevel.RUNNER,
        label: msg`Runner`,
        Icon: IconPlayerPlay,
      },
      {
        value: MetadataShareAccessLevel.EDITOR,
        label: msg`Editor`,
        Icon: IconPencil,
      },
    ],
    defaultValue: MetadataShareAccessLevel.VIEWER,
    everyoneValue: MetadataShareAccessLevel.EDITOR,
  };
