import { type OpenRecordInWithoutSidePanel } from '@/object-record/record-index/types/OpenRecordInWithoutSidePanel';
import { type MessageDescriptor } from '@lingui/core';
import { msg } from '@lingui/core/macro';
import { OpenRecordIn } from 'twenty-shared/types';
import {
  IconAddressBook,
  type IconComponent,
  IconLayoutColumns,
} from 'twenty-ui/icon';

export const OPEN_RECORD_IN_OPTIONS = {
  [OpenRecordIn.RECORD_PAGE]: {
    Icon: IconAddressBook,
    label: msg`Full page`,
  },
  [OpenRecordIn.SPLIT_VIEW]: {
    Icon: IconLayoutColumns,
    label: msg`Split view`,
  },
} satisfies Record<
  OpenRecordInWithoutSidePanel,
  { Icon: IconComponent; label: MessageDescriptor }
>;
