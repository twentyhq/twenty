import { msg } from '@lingui/core/macro';
import {
  IconEye,
  IconLock,
  IconPencil,
  IconPlayerPlay,
  IconPlus,
  IconShare,
  IconTrash,
} from 'twenty-ui/icon';

export const SETTINGS_ROLE_ITEM_ACTIONS = {
  read: { label: msg`See`, Icon: IconEye },
  run: { label: msg`Run`, Icon: IconPlayerPlay },
  update: { label: msg`Edit`, Icon: IconPencil },
  create: { label: msg`Create`, Icon: IconPlus },
  createPrivate: { label: msg`Create private`, Icon: IconLock },
  share: { label: msg`Share`, Icon: IconShare },
  delete: { label: msg`Delete`, Icon: IconTrash },
};
