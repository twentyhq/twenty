/* @license Enterprise */

import { type RecordShareInput } from 'src/engine/permissions/internal/record-share/types/record-share-input.type';

export type RecordShare = RecordShareInput & {
  id: string;
};
