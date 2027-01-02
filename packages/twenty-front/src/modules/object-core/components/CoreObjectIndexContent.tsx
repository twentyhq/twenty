import { type ReactNode } from 'react';
import { isDefined } from 'twenty-shared/utils';

import { CoreObjectIndexPageLayout } from '@/object-core/components/CoreObjectIndexPageLayout';
import { CoreObjectTable } from '@/object-core/components/CoreObjectTable';
import { CoreObjectTableAddNewRow } from '@/object-core/components/CoreObjectTableAddNewRow';
import { CoreObjectFilterButton } from '@/object-core/filters/components/CoreObjectFilterButton';
import { type CoreObjectFilters } from '@/object-core/filters/types/CoreObjectFilters';
import { hasAppliedCoreObjectFilters } from '@/object-core/filters/utils/hasAppliedCoreObjectFilters';
import { type useCoreObjectsSelection } from '@/object-core/hooks/useCoreObjectsSelection';
import { type CoreObjectTableColumn } from '@/object-core/types/CoreObjectTableColumn';
import { SidePanelToggleButton } from '@/side-panel/components/SidePanelToggleButton';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';

type CoreObjectIndexContentProps<TItem extends { id: string }> = {
  tableId: string;
  labelPlural: string;
  icon: ReactNode;
  commands: ReactNode;
  columns: CoreObjectTableColumn<TItem>[];
  items: TItem[];
  getItemLink: (item: TItem) => string;
  selection: Omit<ReturnType<typeof useCoreObjectsSelection>, 'selectedItems'>;
  isItemSelectable?: (item: TItem) => boolean;
  filters: CoreObjectFilters;
  emptyState: { title: string; subTitle: string; buttonTitle: string };
  noMatchState: { title: string; subTitle: string };
  // Left out when the user cannot create one
  creation?: { label: string; onCreate: () => void; isCreating?: boolean };
  isInitialLoading: boolean;
  error: unknown;
  hasNextPage?: boolean;
  isFetchingNextPage?: boolean;
  onFetchNextPage?: () => void;
  children?: ReactNode;
};

export const CoreObjectIndexContent = <TItem extends { id: string }>({
  tableId,
  labelPlural,
  icon,
  commands,
  columns,
  items,
  getItemLink,
  selection,
  isItemSelectable,
  filters,
  emptyState,
  noMatchState,
  creation,
  isInitialLoading,
  error,
  hasNextPage = false,
  isFetchingNextPage,
  onFetchNextPage,
  children,
}: CoreObjectIndexContentProps<TItem>) => {
  const filterSettings = useAtomStateValue(filters.filterSettingsState);
  const hasAppliedFilters = hasAppliedCoreObjectFilters({
    filterSettings,
    defaultFilterSettings: filters.defaultFilterSettings,
    filterFields: filters.filterFields,
  });

  const hasError = isDefined(error);

  return (
    <CoreObjectIndexPageLayout
      labelPlural={labelPlural}
      icon={icon}
      numberOfSelectedRecords={selection.selectedRowCount}
      actionButton={
        <>
          {commands}
          <CoreObjectFilterButton
            isFilterActive={hasAppliedFilters}
            filtersPage={filters.sidePanelPage}
          />
          <SidePanelToggleButton />
        </>
      }
      isInitialLoading={isInitialLoading}
      hasError={hasError}
      isEmpty={
        !isInitialLoading && !hasError && !hasNextPage && items.length === 0
      }
      emptyState={{
        ...(hasAppliedFilters ? noMatchState : emptyState),
        hasAppliedFilters,
        buttonTitle: emptyState.buttonTitle,
        onButtonClick: creation?.onCreate,
      }}
      hasNextPage={hasNextPage}
      isFetchingNextPage={isFetchingNextPage}
      onFetchNextPage={onFetchNextPage}
    >
      {children}
      <CoreObjectTable
        tableId={tableId}
        columns={columns}
        items={items}
        getItemKey={({ id }) => id}
        getItemLink={getItemLink}
        selection={{
          selectedRowIds: selection.selectedRowIds,
          onToggleRow: selection.toggleRow,
          onToggleAllRows: selection.selectRows,
          isItemSelectable,
        }}
      />
      {isDefined(creation) && (
        <CoreObjectTableAddNewRow
          label={creation.label}
          onClick={creation.onCreate}
          disabled={creation.isCreating}
          hasCheckboxColumn
        />
      )}
    </CoreObjectIndexPageLayout>
  );
};
