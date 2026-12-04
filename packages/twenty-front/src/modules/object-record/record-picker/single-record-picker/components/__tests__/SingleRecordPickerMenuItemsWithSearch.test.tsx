import { i18n } from '@lingui/core';
import { I18nProvider } from '@lingui/react';
import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Provider as JotaiProvider, createStore } from 'jotai';

import { searchRecordStoreFamilyState } from '@/object-record/record-picker/multiple-record-picker/states/searchRecordStoreComponentFamilyState';
import { SingleRecordPickerMenuItemsWithSearch } from '@/object-record/record-picker/single-record-picker/components/SingleRecordPickerMenuItemsWithSearch';
import { SingleRecordPickerComponentInstanceContext } from '@/object-record/record-picker/single-record-picker/states/contexts/SingleRecordPickerComponentInstanceContext';
import { singleRecordPickerSearchFilterComponentState } from '@/object-record/record-picker/single-record-picker/states/singleRecordPickerSearchFilterComponentState';
import { type RecordPickerPickableMorphItem } from '@/object-record/record-picker/types/RecordPickerPickableMorphItem';
import { focusStackState } from '@/ui/utilities/focus/states/focusStackState';
import { FocusComponentType } from '@/ui/utilities/focus/types/FocusComponentType';

const mockUseSingleRecordPickerRecords = jest.fn();

jest.mock(
  '@/object-record/record-picker/single-record-picker/hooks/useSingleRecordPickerRecords',
  () => ({
    useSingleRecordPickerRecords: () => mockUseSingleRecordPickerRecords(),
  }),
);
jest.mock('@/object-metadata/hooks/useObjectMetadataItems', () => ({
  useObjectMetadataItems: () => ({ objectMetadataItems: [] }),
}));
jest.mock('@/object-record/hooks/useObjectPermissions', () => ({
  useObjectPermissions: () => ({ objectPermissionsByObjectMetadataId: {} }),
}));
jest.mock('@/apollo/components/ToastOnQueryErrorEffect', () => ({
  ToastOnQueryErrorEffect: () => null,
}));
jest.mock('@/ui/layout/dropdown/components/DropdownMenuSearchInput', () => ({
  DropdownMenuSearchInput: ({
    onChange,
  }: {
    onChange: (event: React.ChangeEvent<HTMLInputElement>) => void;
  }) => <input aria-label="Search" onChange={onChange} />,
}));

const instanceId = 'single-record-picker-menu-items-with-search-test';
const focusId = 'single-record-picker-menu-items-with-search-test-focus';

const records = [
  { recordId: 'record-john', label: 'John Doe' },
  { recordId: 'record-jane', label: 'Jane Roe' },
];

const allRecordIds = records.map(({ recordId }) => recordId);

const toPickableMorphItems = (
  recordIds: string[],
): RecordPickerPickableMorphItem[] =>
  recordIds.map((recordId) => ({
    recordId,
    objectMetadataId: 'workspace-member-metadata-id',
    isSelected: false,
    isMatchingSearchFilter: true,
  }));

const renderPicker = () => {
  const store = createStore();

  store.set(focusStackState.atom, [
    {
      focusId,
      componentInstance: {
        componentType: FocusComponentType.DROPDOWN,
        componentInstanceId: focusId,
      },
      globalHotkeysConfig: {
        enableGlobalHotkeysWithModifiers: true,
        enableGlobalHotkeysConflictingWithKeyboard: true,
      },
    },
  ]);

  records.forEach(({ recordId, label }) =>
    store.set(searchRecordStoreFamilyState.atomFamily(recordId), {
      recordId,
      label,
      objectLabelSingular: 'Workspace Member',
      objectNameSingular: 'workspaceMember',
      tsRank: 0,
      tsRankCD: 0,
    }),
  );

  const setRecords = ({
    recordIds,
    loading,
  }: {
    recordIds: string[];
    loading: boolean;
  }) =>
    mockUseSingleRecordPickerRecords.mockReturnValue({
      pickableMorphItems: toPickableMorphItems(recordIds),
      loading,
    });

  setRecords({ recordIds: allRecordIds, loading: false });

  const onMorphItemSelected = jest.fn();

  const renderPickerElement = () => (
    <I18nProvider i18n={i18n}>
      <JotaiProvider store={store}>
        <SingleRecordPickerComponentInstanceContext.Provider
          value={{ instanceId }}
        >
          <SingleRecordPickerMenuItemsWithSearch
            emptyLabel="No Assignee"
            objectNameSingulars={['workspaceMember']}
            onMorphItemSelected={onMorphItemSelected}
            focusId={focusId}
          />
        </SingleRecordPickerComponentInstanceContext.Provider>
      </JotaiProvider>
    </I18nProvider>
  );

  const { rerender, unmount } = render(renderPickerElement());

  const typeSearch = (searchFilter: string) => {
    setRecords({ recordIds: allRecordIds, loading: true });
    act(() => {
      store.set(
        singleRecordPickerSearchFilterComponentState.atomFamily({ instanceId }),
        searchFilter,
      );
    });
    rerender(renderPickerElement());
  };

  const receiveResults = (recordIds: string[]) => {
    setRecords({ recordIds, loading: false });
    rerender(renderPickerElement());
  };

  return {
    onMorphItemSelected,
    typeSearch,
    receiveResults,
    user: userEvent.setup(),
    unmount,
    renderPickerElement,
    store,
    setRecords,
  };
};

describe('SingleRecordPickerMenuItemsWithSearch', () => {
  beforeAll(() => {
    i18n.load('en', {});
    i18n.activate('en');
  });

  it('should not select anything on Enter before a search', async () => {
    const { onMorphItemSelected, user } = renderPicker();

    await user.keyboard('{Enter}');

    expect(onMorphItemSelected).not.toHaveBeenCalled();
  });

  it('should select the first match on Enter after a search', async () => {
    const { onMorphItemSelected, typeSearch, receiveResults, user } =
      renderPicker();

    typeSearch('jane');
    receiveResults(['record-jane']);

    await user.keyboard('{Enter}');

    expect(onMorphItemSelected).toHaveBeenCalledTimes(1);
    expect(onMorphItemSelected).toHaveBeenCalledWith(
      expect.objectContaining({ recordId: 'record-jane' }),
    );
  });

  it('should not select anything on Enter if new search results are still loading', async () => {
    const { onMorphItemSelected, typeSearch, receiveResults, user } =
      renderPicker();

    typeSearch('j');
    receiveResults(['record-john']);

    typeSearch('jane');

    await user.keyboard('{Enter}');

    expect(onMorphItemSelected).not.toHaveBeenCalled();
  });

  it('should not select anything on Enter after clearing the search input', async () => {
    const { onMorphItemSelected, typeSearch, receiveResults, user } =
      renderPicker();

    typeSearch('jane');
    receiveResults(['record-jane']);

    typeSearch('');
    receiveResults(allRecordIds);

    await user.keyboard('{Enter}');

    expect(onMorphItemSelected).not.toHaveBeenCalled();
  });

  it('should not select anything on Enter when reopening the picker after a search', async () => {
    const {
      onMorphItemSelected,
      typeSearch,
      receiveResults,
      user,
      unmount,
      renderPickerElement,
      store,
      setRecords,
    } = renderPicker();

    typeSearch('jane');
    receiveResults(['record-jane']);

    unmount();

    act(() => {
      store.set(
        singleRecordPickerSearchFilterComponentState.atomFamily({ instanceId }),
        '',
      );
    });
    setRecords({ recordIds: allRecordIds, loading: false });

    render(renderPickerElement());

    await user.keyboard('{Enter}');

    expect(onMorphItemSelected).not.toHaveBeenCalled();
  });

  it('should keep the empty option once the user arrows back to it', async () => {
    const { onMorphItemSelected, typeSearch, receiveResults, user } =
      renderPicker();

    typeSearch('jane');
    receiveResults(['record-jane']);

    await user.keyboard('{ArrowUp}');
    receiveResults(['record-jane']);
    await user.keyboard('{Enter}');

    expect(onMorphItemSelected).toHaveBeenCalledTimes(1);
    expect(onMorphItemSelected).toHaveBeenCalledWith();
  });

  it('should select the first match on Enter when the empty option was highlighted before typing', async () => {
    const { onMorphItemSelected, receiveResults, setRecords, user } =
      renderPicker();

    await user.keyboard('{ArrowDown}');

    setRecords({ recordIds: allRecordIds, loading: true });
    await user.type(screen.getByRole('textbox', { name: 'Search' }), 'jane');
    receiveResults(['record-jane']);

    await user.keyboard('{Enter}');

    expect(onMorphItemSelected).toHaveBeenCalledTimes(1);
    expect(onMorphItemSelected).toHaveBeenCalledWith(
      expect.objectContaining({ recordId: 'record-jane' }),
    );
  });
});
