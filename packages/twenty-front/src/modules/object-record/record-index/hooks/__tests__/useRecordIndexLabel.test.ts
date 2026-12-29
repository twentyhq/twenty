import { renderHook } from '@testing-library/react';
import { StandardObjectNameSingular } from 'twenty-shared/types';

import { useRecordIndexLabel } from '@/object-record/record-index/hooks/useRecordIndexLabel';
import { useIsFeatureEnabled } from '@/workspace/hooks/useIsFeatureEnabled';

jest.mock('@/workspace/hooks/useIsFeatureEnabled');

describe('useRecordIndexLabel', () => {
  it.each(['Chats', 'Inbox threads'])(
    'shows Inbox when the stored thread label is %s',
    (labelPlural) => {
      jest.mocked(useIsFeatureEnabled).mockReturnValue(true);

      const { result } = renderHook(() =>
        useRecordIndexLabel({
          nameSingular: StandardObjectNameSingular.InboxThread,
          labelPlural,
        }),
      );

      expect(result.current).toBe('Inbox');
    },
  );

  it.each([
    { nameSingular: StandardObjectNameSingular.InboxThread, enabled: false },
    { nameSingular: 'customChat', enabled: true },
  ])(
    'keeps the Chats label for $nameSingular with Inbox enabled = $enabled',
    ({ nameSingular, enabled }) => {
      jest.mocked(useIsFeatureEnabled).mockReturnValue(enabled);

      const { result } = renderHook(() =>
        useRecordIndexLabel({ nameSingular, labelPlural: 'Chats' }),
      );

      expect(result.current).toBe('Chats');
    },
  );
});
