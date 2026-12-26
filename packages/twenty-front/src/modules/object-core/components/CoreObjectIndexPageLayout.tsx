import { styled } from '@linaria/react';
import { type ReactNode } from 'react';
import { isDefined } from 'twenty-shared/utils';
import { IconPlus } from 'twenty-ui/icon';

import { CoreObjectTableFetchMoreTrigger } from '@/object-core/components/CoreObjectTableFetchMoreTrigger';
import { RecordIndexEmptyStateDisplay } from '@/object-record/record-index/components/RecordIndexEmptyStateDisplay';
import { RecordIndexPageHeaderTitle } from '@/object-record/record-index/components/RecordIndexPageHeaderTitle';
import { PageCardHeader } from '@/ui/layout/page/components/PageCardHeader';
import { PageCardLayout } from '@/ui/layout/page/components/PageCardLayout';
import { PageTitle } from '@/ui/utilities/page-title/components/PageTitle';
import { useLingui } from '@lingui/react/macro';

const StyledTableContainer = styled.div`
  height: 100%;
  overflow: auto;
  width: 100%;
`;

type CoreObjectIndexPageEmptyState = {
  title: string;
  subTitle: string;
  hasAppliedFilters?: boolean;
  buttonTitle?: string;
  onButtonClick?: () => void;
};

type CoreObjectIndexPageLayoutProps = {
  labelPlural: string;
  icon: ReactNode;
  numberOfSelectedRecords?: number;
  actionButton?: ReactNode;
  banner?: ReactNode;
  isInitialLoading: boolean;
  hasError: boolean;
  isEmpty: boolean;
  emptyState: CoreObjectIndexPageEmptyState;
  hasNextPage?: boolean;
  isFetchingNextPage?: boolean;
  onFetchNextPage?: () => void;
  children: ReactNode;
};

export const CoreObjectIndexPageLayout = ({
  labelPlural,
  icon,
  numberOfSelectedRecords = 0,
  actionButton,
  banner,
  isInitialLoading,
  hasError,
  isEmpty,
  emptyState,
  hasNextPage = false,
  isFetchingNextPage = false,
  onFetchNextPage,
  children,
}: CoreObjectIndexPageLayoutProps) => {
  const { t } = useLingui();
  return (
    <>
      <PageTitle title={labelPlural} />
      <PageCardLayout
        header={
          <PageCardHeader
            icon={icon}
            title={
              <RecordIndexPageHeaderTitle
                label={labelPlural}
                numberOfSelectedRecords={numberOfSelectedRecords}
              />
            }
            actionButton={actionButton}
          />
        }
      >
        {banner}
        <StyledTableContainer>
          {hasError && (
            <RecordIndexEmptyStateDisplay
              animatedPlaceholderType="errorIndex"
              title={t`Something went wrong`}
              subTitle={t`We could not load your ${labelPlural}. Please try again later.`}
            />
          )}
          {isEmpty && (
            <RecordIndexEmptyStateDisplay
              animatedPlaceholderType={
                emptyState.hasAppliedFilters ? 'noMatchRecord' : 'noRecord'
              }
              title={emptyState.title}
              subTitle={emptyState.subTitle}
              ButtonIcon={IconPlus}
              buttonTitle={emptyState.buttonTitle}
              onButtonClick={emptyState.onButtonClick}
            />
          )}
          {!isInitialLoading && !hasError && !isEmpty && (
            <>
              {children}
              {hasNextPage && isDefined(onFetchNextPage) && (
                <CoreObjectTableFetchMoreTrigger
                  isFetchingNextPage={isFetchingNextPage}
                  onFetchNextPage={onFetchNextPage}
                />
              )}
            </>
          )}
        </StyledTableContainer>
      </PageCardLayout>
    </>
  );
};
