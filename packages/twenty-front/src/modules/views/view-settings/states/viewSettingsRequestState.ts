import { createAtomState } from '@/ui/utilities/state/jotai/utils/createAtomState';

export type ViewSettingsRequest = {
  viewId: string;
  shouldFocusName: boolean;
};

export const viewSettingsRequestState =
  createAtomState<ViewSettingsRequest | null>({
    key: 'viewSettingsRequestState',
    defaultValue: null,
  });
