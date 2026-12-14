import { CombinedGraphQLErrors } from '@apollo/client/errors';
import { act, renderHook } from '@testing-library/react';

import { useRecordSeededDraft } from '@/object-record/record-seeded-draft/hooks/useRecordSeededDraft';

type DraftProps = {
  subject: string;
  resetKey?: string;
};

const mockPersist = jest.fn();

const renderDraftHook = (initialProps: DraftProps) =>
  renderHook(
    ({ subject, resetKey }: DraftProps) =>
      useRecordSeededDraft({
        upstreamDraft: { subject },
        onPersist: mockPersist,
        resetKey,
      }),
    { initialProps },
  );

describe('useRecordSeededDraft', () => {
  beforeEach(() => {
    jest.useFakeTimers();
  });

  afterEach(() => {
    jest.runOnlyPendingTimers();
    jest.useRealTimers();
    jest.resetAllMocks();
  });

  it('should adopt a remote change when the draft is pristine', () => {
    const { result, rerender } = renderDraftHook({ subject: '' });

    const initialResyncKey = result.current.draftResyncKey;

    rerender({ subject: 'Written remotely' });

    expect(result.current.draft.subject).toBe('Written remotely');
    expect(result.current.draftResyncKey).not.toBe(initialResyncKey);
  });

  it('should keep the local draft when its own persist echoes back', () => {
    const { result, rerender } = renderDraftHook({ subject: '' });

    act(() => {
      result.current.updateDraft({ subject: 'Typed locally' });
    });

    act(() => {
      jest.runOnlyPendingTimers();
    });

    expect(mockPersist).toHaveBeenCalledWith({ subject: 'Typed locally' });

    const resyncKeyBeforeEcho = result.current.draftResyncKey;

    rerender({ subject: 'Typed locally' });

    expect(result.current.draft.subject).toBe('Typed locally');
    expect(result.current.draftResyncKey).toBe(resyncKeyBeforeEcho);
  });

  it('should let unsaved local edits win over a concurrent remote change', () => {
    const { result, rerender } = renderDraftHook({ subject: '' });

    act(() => {
      result.current.updateDraft({ subject: 'Typed locally' });
    });

    rerender({ subject: 'Concurrent remote change' });

    expect(result.current.draft.subject).toBe('Typed locally');
    expect(result.current.isDirty).toBe(true);

    act(() => {
      jest.runOnlyPendingTimers();
    });

    expect(mockPersist).toHaveBeenCalledWith({ subject: 'Typed locally' });
  });

  it('should adopt a remote change arriving after local edits were persisted and echoed', async () => {
    const { result, rerender } = renderDraftHook({ subject: '' });

    act(() => {
      result.current.updateDraft({ subject: 'Typed locally' });
    });

    await act(async () => {
      jest.runOnlyPendingTimers();
    });

    rerender({ subject: 'Typed locally' });

    const resyncKeyAfterEcho = result.current.draftResyncKey;

    rerender({ subject: 'Updated remotely afterwards' });

    expect(result.current.draft.subject).toBe('Updated remotely afterwards');
    expect(result.current.draftResyncKey).not.toBe(resyncKeyAfterEcho);
  });

  it('should send one save at a time and ignore the late echo of an older one', async () => {
    const pendingSaves: (() => void)[] = [];

    mockPersist.mockImplementation(
      () => new Promise<void>((resolve) => pendingSaves.push(resolve)),
    );

    const { result, rerender } = renderDraftHook({ subject: '' });

    act(() => {
      result.current.updateDraft({ subject: 'First line' });
    });
    act(() => {
      jest.runOnlyPendingTimers();
    });
    rerender({ subject: 'First line' });

    act(() => {
      result.current.updateDraft({ subject: 'First line, second line' });
    });
    act(() => {
      jest.runOnlyPendingTimers();
    });
    rerender({ subject: 'First line, second line' });

    expect(mockPersist).toHaveBeenCalledTimes(1);

    const resyncKeyBeforeStaleEcho = result.current.draftResyncKey;

    rerender({ subject: 'First line' });

    expect(result.current.draft.subject).toBe('First line, second line');
    expect(result.current.draftResyncKey).toBe(resyncKeyBeforeStaleEcho);

    await act(async () => {
      pendingSaves[0]();
    });

    expect(mockPersist).toHaveBeenCalledTimes(2);
    expect(mockPersist).toHaveBeenLastCalledWith({
      subject: 'First line, second line',
    });

    await act(async () => {
      pendingSaves[1]();
    });
    rerender({ subject: 'First line, second line' });

    expect(result.current.draft.subject).toBe('First line, second line');
    expect(result.current.isDirty).toBe(false);
  });

  it('should still send a save that was waiting when the editor goes away', async () => {
    const pendingSaves: (() => void)[] = [];

    mockPersist.mockImplementation(
      () => new Promise<void>((resolve) => pendingSaves.push(resolve)),
    );

    const { result, unmount } = renderDraftHook({ subject: '' });

    act(() => {
      result.current.updateDraft({ subject: 'Saving slowly' });
    });
    act(() => {
      jest.runOnlyPendingTimers();
    });
    act(() => {
      result.current.updateDraft({ subject: 'Typed then navigated away' });
    });

    unmount();

    expect(mockPersist).toHaveBeenCalledTimes(1);

    await act(async () => {
      pendingSaves[0]();
    });

    expect(mockPersist).toHaveBeenLastCalledWith({
      subject: 'Typed then navigated away',
    });
  });

  it('should retry a failed save until it lands and report the failure meanwhile', async () => {
    mockPersist
      .mockRejectedValueOnce(new Error('Offline'))
      .mockResolvedValueOnce(undefined);

    const { result } = renderDraftHook({ subject: '' });

    act(() => {
      result.current.updateDraft({ subject: 'Typed offline' });
    });
    await act(async () => {
      jest.runOnlyPendingTimers();
    });

    expect(result.current.saveFailureStatus).toBe('retrying');
    expect(result.current.isDirty).toBe(true);

    await act(async () => {
      jest.runOnlyPendingTimers();
    });

    expect(mockPersist).toHaveBeenCalledTimes(2);
    expect(mockPersist).toHaveBeenLastCalledWith({ subject: 'Typed offline' });
    expect(result.current.saveFailureStatus).toBeNull();
  });

  it('should not retry a save the server rejected and report it as failed', async () => {
    mockPersist.mockRejectedValueOnce(
      new CombinedGraphQLErrors({ errors: [{ message: 'Forbidden' }] }),
    );

    const { result } = renderDraftHook({ subject: '' });

    act(() => {
      result.current.updateDraft({ subject: 'Not allowed' });
    });
    await act(async () => {
      jest.runOnlyPendingTimers();
    });
    await act(async () => {
      jest.runOnlyPendingTimers();
    });

    expect(mockPersist).toHaveBeenCalledTimes(1);
    expect(result.current.saveFailureStatus).toBe('failed');
  });

  it('should send a newer edit instead of retrying the failed save', async () => {
    mockPersist
      .mockRejectedValueOnce(new Error('Offline'))
      .mockResolvedValue(undefined);

    const { result } = renderDraftHook({ subject: '' });

    act(() => {
      result.current.updateDraft({ subject: 'Typed offline' });
    });
    await act(async () => {
      jest.advanceTimersByTime(500);
    });

    act(() => {
      result.current.updateDraft({ subject: 'Typed offline, then more' });
    });
    await act(async () => {
      jest.advanceTimersByTime(500);
    });

    expect(mockPersist).toHaveBeenCalledTimes(2);
    expect(mockPersist).toHaveBeenLastCalledWith({
      subject: 'Typed offline, then more',
    });

    await act(async () => {
      jest.runOnlyPendingTimers();
    });

    expect(mockPersist).toHaveBeenCalledTimes(2);
    expect(result.current.saveFailureStatus).toBeNull();
  });

  it('should retry a failed save as soon as the browser is back online', async () => {
    mockPersist
      .mockRejectedValueOnce(new Error('Offline'))
      .mockResolvedValueOnce(undefined);

    const { result } = renderDraftHook({ subject: '' });

    act(() => {
      result.current.updateDraft({ subject: 'Typed offline' });
    });
    await act(async () => {
      jest.advanceTimersByTime(500);
    });

    expect(mockPersist).toHaveBeenCalledTimes(1);

    await act(async () => {
      window.dispatchEvent(new Event('online'));
    });

    expect(mockPersist).toHaveBeenCalledTimes(2);
    expect(result.current.saveFailureStatus).toBeNull();
  });

  it('should flush the pending persist on unmount', () => {
    const { result, unmount } = renderDraftHook({ subject: '' });

    act(() => {
      result.current.updateDraft({ subject: 'Typed then navigated away' });
    });

    unmount();

    expect(mockPersist).toHaveBeenCalledWith({
      subject: 'Typed then navigated away',
    });
  });

  it('should reseed and drop the pending persist when the reset key changes', () => {
    const { result, rerender } = renderDraftHook({
      subject: 'First record body',
      resetKey: 'record-1',
    });

    act(() => {
      result.current.updateDraft({ subject: 'Edited on first record' });
    });

    const resyncKeyBeforeReset = result.current.draftResyncKey;

    rerender({ subject: 'Second record body', resetKey: 'record-2' });

    expect(result.current.draft.subject).toBe('Second record body');
    expect(result.current.draftResyncKey).not.toBe(resyncKeyBeforeReset);

    act(() => {
      jest.runOnlyPendingTimers();
    });

    expect(mockPersist).not.toHaveBeenCalled();
  });

  it('should drop a pending persist when the reset key cycles back within the debounce', () => {
    const { result, rerender } = renderDraftHook({
      subject: 'Record A body',
      resetKey: 'record-a',
    });

    act(() => {
      result.current.updateDraft({ subject: 'Edited on record A' });
    });

    rerender({ subject: 'Record B body', resetKey: 'record-b' });
    rerender({ subject: 'Record A body', resetKey: 'record-a' });

    act(() => {
      jest.runOnlyPendingTimers();
    });

    expect(mockPersist).not.toHaveBeenCalled();
    expect(result.current.draft.subject).toBe('Record A body');
  });

  it('should hold off adoption between markDirty and the serialized update', () => {
    const { result, rerender } = renderDraftHook({ subject: 'Initial' });

    act(() => {
      result.current.markDirty();
    });

    expect(result.current.isDirty).toBe(true);

    rerender({ subject: 'Remote change during serialization' });

    expect(result.current.draft.subject).toBe('Initial');

    act(() => {
      result.current.updateDraft({ subject: 'Serialized local edit' });
    });

    act(() => {
      jest.runOnlyPendingTimers();
    });

    expect(mockPersist).toHaveBeenCalledWith({
      subject: 'Serialized local edit',
    });
  });

  it('should report a pristine draft as not dirty', () => {
    const { result, rerender } = renderDraftHook({ subject: 'Initial' });

    expect(result.current.isDirty).toBe(false);

    rerender({ subject: 'Remote change' });

    expect(result.current.isDirty).toBe(false);
  });
});
