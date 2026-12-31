import { msg } from '@lingui/core/macro';
import { IconEye, IconKey, IconPencil } from 'twenty-ui/icon';

import { type SharingAccessLevels } from '@/object-record/record-sharing/types/SharingAccessLevels';
import { RecordShareAccessLevel } from '~/generated-metadata/graphql';

export const RECORD_SHARE_ACCESS_LEVELS: SharingAccessLevels<RecordShareAccessLevel> =
  {
    options: [
      { value: RecordShareAccessLevel.READ, label: msg`Viewer`, Icon: IconEye },
      {
        value: RecordShareAccessLevel.READ_WRITE,
        label: msg`Editor`,
        Icon: IconPencil,
      },
      {
        value: RecordShareAccessLevel.FULL,
        label: msg`Full access`,
        Icon: IconKey,
      },
    ],
    defaultValue: RecordShareAccessLevel.READ,
    everyoneValue: RecordShareAccessLevel.READ_WRITE,
  };
