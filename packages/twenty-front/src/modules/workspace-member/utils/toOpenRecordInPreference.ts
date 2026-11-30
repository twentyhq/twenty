import { DEFAULT_OPEN_RECORD_IN_PREFERENCE } from '@/object-record/record-index/constants/DefaultOpenRecordInPreference';
import { type OpenRecordInPreference } from '@/workspace-member/types/OpenRecordInPreference';
import { OpenRecordIn } from 'twenty-shared/types';

export const isOpenRecordInPreference = (
  value: unknown,
): value is OpenRecordInPreference =>
  value === OpenRecordIn.SIDE_PANEL || value === OpenRecordIn.RECORD_PAGE;

export const toOpenRecordInPreference = (
  openRecordIn: string | null | undefined,
): OpenRecordInPreference =>
  isOpenRecordInPreference(openRecordIn)
    ? openRecordIn
    : DEFAULT_OPEN_RECORD_IN_PREFERENCE;
