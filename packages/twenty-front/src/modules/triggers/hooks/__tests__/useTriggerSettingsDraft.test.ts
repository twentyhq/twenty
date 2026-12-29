import { act, renderHook } from '@testing-library/react';

import { useTriggerSettingsDraft } from '@/triggers/hooks/useTriggerSettingsDraft';
import { buildDefaultCronTriggerSettings } from '@/triggers/utils/buildDefaultCronTriggerSettings';

const mockUpdateTriggerSettings = jest.fn();

jest.mock('@/triggers/hooks/usePersistTrigger', () => ({
  usePersistTrigger: () => ({
    updateTriggerSettings: mockUpdateTriggerSettings,
  }),
}));

jest.mock('@/object-metadata/hooks/useObjectMetadataItems', () => ({
  useObjectMetadataItems: () => ({ objectMetadataItems: [] }),
}));

const renderDraft = () =>
  renderHook(() =>
    useTriggerSettingsDraft({
      triggerId: 'trigger-1',
      savedSettings: buildDefaultCronTriggerSettings('0 9 * * *'),
    }),
  );

describe('useTriggerSettingsDraft', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    mockUpdateTriggerSettings.mockClear();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('saves the last edit once typing stops', () => {
    const { result } = renderDraft();

    act(() => result.current.updateSettings({ pattern: '0 8 * * *' }));
    act(() => result.current.updateSettings({ pattern: '0 7 * * *' }));
    act(() => jest.runAllTimers());

    expect(mockUpdateTriggerSettings).toHaveBeenCalledTimes(1);
    expect(mockUpdateTriggerSettings).toHaveBeenCalledWith({
      id: 'trigger-1',
      settings: buildDefaultCronTriggerSettings('0 7 * * *'),
    });
  });

  it('shows but does not save an unfinished edit', () => {
    const { result } = renderDraft();

    act(() => result.current.updateSettings({ pattern: '0 7' }));
    act(() => jest.runAllTimers());

    expect(result.current.settings.pattern).toBe('0 7');
    expect(mockUpdateTriggerSettings).not.toHaveBeenCalled();
  });

  it('saves a pending edit when the editor closes', () => {
    const { result, unmount } = renderDraft();

    act(() => result.current.updateSettings({ pattern: '0 7 * * *' }));
    unmount();

    expect(mockUpdateTriggerSettings).toHaveBeenCalledTimes(1);
  });
});
