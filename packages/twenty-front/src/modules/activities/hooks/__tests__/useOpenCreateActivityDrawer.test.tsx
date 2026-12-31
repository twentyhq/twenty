import { act, renderHook } from '@testing-library/react';

import { useOpenCreateActivityDrawer } from '@/activities/hooks/useOpenCreateActivityDrawer';
import { activityTargetableEntityArrayState } from '@/activities/states/activityTargetableEntityArrayState';
import { isUpsertingActivityInDBState } from '@/activities/states/isCreatingActivityInDBState';
import { newRecordTitleCellToOpenState } from '@/object-record/record-title-cell/states/newRecordTitleCellToOpenState';
import { StandardObjectNameSingular } from 'twenty-shared/types';
import { jotaiStore } from '@/ui/utilities/state/jotai/jotaiStore';
import { getJestMetadataAndApolloMocksWrapper } from '~/testing/jest/getJestMetadataAndApolloMocksWrapper';

const mockCreateOneNote = jest.fn();
const mockCreateManyNoteTargets = jest.fn();

jest.mock('@/object-record/hooks/useCreateOneRecord', () => ({
  useCreateOneRecord: () => ({ createOneRecord: mockCreateOneNote }),
}));

jest.mock('@/object-record/hooks/useCreateManyRecords', () => ({
  useCreateManyRecords: () => ({
    createManyRecords: mockCreateManyNoteTargets,
  }),
}));

const mockOpenRecordShowPage = jest.fn();

jest.mock('@/object-record/record-index/hooks/useOpenRecordShowPage', () => ({
  useOpenRecordShowPage: () => ({
    openRecordShowPage: mockOpenRecordShowPage,
  }),
}));

const Wrapper = getJestMetadataAndApolloMocksWrapper({
  apolloMocks: [],
});

const fakeNoteId = 'fake-note-id';

describe('useOpenCreateActivityDrawer', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockCreateOneNote.mockResolvedValue({ id: fakeNoteId });
    mockCreateManyNoteTargets.mockResolvedValue([]);
  });

  it('should create a note without an empty junction record then open it beside the current page with its title in edit mode', async () => {
    const { result } = renderHook(
      () =>
        useOpenCreateActivityDrawer({
          activityObjectNameSingular: StandardObjectNameSingular.Note,
        }),
      { wrapper: Wrapper },
    );

    await act(async () => {
      await result.current({
        targetableObjects: [],
      });
    });

    expect(mockCreateOneNote).toHaveBeenCalledWith({
      position: 'last',
    });

    expect(mockCreateManyNoteTargets).not.toHaveBeenCalled();

    expect(mockOpenRecordShowPage).toHaveBeenCalledTimes(1);
    expect(mockOpenRecordShowPage).toHaveBeenCalledWith({
      recordId: fakeNoteId,
      objectNameSingular: StandardObjectNameSingular.Note,
      shouldOpenBesideCurrentPage: true,
    });

    expect(jotaiStore.get(newRecordTitleCellToOpenState.atom)).toEqual({
      recordId: fakeNoteId,
      fieldName: 'title',
    });
    expect(jotaiStore.get(activityTargetableEntityArrayState.atom)).toEqual([]);
    expect(jotaiStore.get(isUpsertingActivityInDBState.atom)).toBe(false);
  });

  it('should create every requested target through junction metadata', async () => {
    const targetableObjects = [
      {
        id: 'company-id',
        targetObjectNameSingular: StandardObjectNameSingular.Company,
      },
      {
        id: 'person-id',
        targetObjectNameSingular: StandardObjectNameSingular.Person,
      },
    ];

    const { result } = renderHook(
      () =>
        useOpenCreateActivityDrawer({
          activityObjectNameSingular: StandardObjectNameSingular.Note,
        }),
      { wrapper: Wrapper },
    );

    await act(async () => {
      await result.current({
        targetableObjects,
      });
    });

    expect(mockCreateOneNote).toHaveBeenCalledWith({
      position: 'last',
    });

    expect(mockCreateManyNoteTargets).toHaveBeenCalledWith({
      recordsToCreate: [
        expect.objectContaining({
          noteId: fakeNoteId,
          targetCompanyId: 'company-id',
        }),
        expect.objectContaining({
          noteId: fakeNoteId,
          targetPersonId: 'person-id',
        }),
      ],
      upsert: true,
    });

    expect(jotaiStore.get(activityTargetableEntityArrayState.atom)).toEqual(
      targetableObjects,
    );
  });

  it('should ignore targets not supported by the junction metadata', async () => {
    const unsupportedTarget = {
      id: 'unsupported-id',
      targetObjectNameSingular: 'unsupportedObject',
    };

    const { result } = renderHook(
      () =>
        useOpenCreateActivityDrawer({
          activityObjectNameSingular: StandardObjectNameSingular.Note,
        }),
      { wrapper: Wrapper },
    );

    await act(async () => {
      await result.current({
        targetableObjects: [unsupportedTarget],
      });
    });

    expect(mockCreateManyNoteTargets).not.toHaveBeenCalled();
    expect(mockOpenRecordShowPage).toHaveBeenCalledTimes(1);
    expect(mockOpenRecordShowPage).toHaveBeenCalledWith({
      recordId: fakeNoteId,
      objectNameSingular: StandardObjectNameSingular.Note,
      shouldOpenBesideCurrentPage: true,
    });
    expect(jotaiStore.get(activityTargetableEntityArrayState.atom)).toEqual([]);
  });
});
