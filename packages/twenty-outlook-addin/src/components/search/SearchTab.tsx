import { isNonEmptyString, isNonEmptyArray } from '@sniptt/guards';
import { useRef, useState } from 'react';
import { IconSearch } from 'twenty-ui/icon';
import { Loader } from 'twenty-ui/primitives/feedback';
import { Input } from 'twenty-ui/primitives/input';
import { isDefined } from 'twenty-shared/utils';

import { SEARCH_DEBOUNCE_MS } from '../../constants/SEARCH_DEBOUNCE_MS';
import { useAsyncData } from '../../hooks/useAsyncData';
import { usePageStack } from '../../hooks/usePageStack';
import { i18n } from '../../shared/i18n';
import { type RecordSummary } from '../../types/RecordSummary';
import { searchRecords } from '../../utils/records/searchRecords';
import { EmptyState } from '../EmptyState';
import { BackBar } from '../navigation/BackBar';
import { RecordPage } from '../record/RecordPage';
import { RecordRow } from '../record/RecordRow';
import { LoadError } from '../LoadError';

type SearchTabProps = {
  frontendUrl: string;
};

export const SearchTab = ({ frontendUrl }: SearchTabProps) => {
  const [searchInput, setSearchInput] = useState('');
  const [searchedText, setSearchedText] = useState('');
  const debounceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const { currentPage, openPage, goBack } = usePageStack();

  const results = useAsyncData({
    key: isNonEmptyString(searchedText) ? searchedText : null,
    load: () => searchRecords(searchedText),
  });

  const changeSearchInput = (value: string) => {
    setSearchInput(value);

    if (isDefined(debounceTimerRef.current)) {
      clearTimeout(debounceTimerRef.current);
    }

    debounceTimerRef.current = setTimeout(
      () => setSearchedText(value.trim()),
      SEARCH_DEBOUNCE_MS,
    );
  };

  const openRecord = ({
    objectName,
    id,
  }: Pick<RecordSummary, 'objectName' | 'id'>) =>
    openPage({ objectName, recordId: id });

  return (
    <div className="search-tab">
      {isDefined(currentPage) && <BackBar onBack={goBack} />}
      {isDefined(currentPage) && (
        <div className="tab-scroll">
          <RecordPage
            key={`${currentPage.objectName}/${currentPage.recordId}`}
            target={currentPage}
            frontendUrl={frontendUrl}
            onOpenRecord={openRecord}
          />
        </div>
      )}
      {/* Kept mounted behind the record page, so going back returns to the same results */}
      <div className="search-view" hidden={isDefined(currentPage)}>
        <div className="search-input">
          <IconSearch size={16} />
          <Input
            aria-label={i18n._('Search Twenty')}
            placeholder={i18n._('Search people, companies…')}
            value={searchInput}
            onChange={(event) => changeSearchInput(event.target.value)}
            type="search"
          />
        </div>
        <div className="tab-scroll">
          {!isDefined(results) && (
            <EmptyState
              icon={<IconSearch />}
              title={i18n._('Search')}
              description={i18n._(
                'Find any record in your workspace and open it here.',
              )}
            />
          )}
          {results?.status === 'loading' && (
            <div className="record-page-status" role="status">
              <Loader />
            </div>
          )}
          {results?.status === 'failed' && (
            <LoadError
              errorMessage={results.errorMessage}
              onRetry={results.retry}
            />
          )}
          {results?.status === 'loaded' && !isNonEmptyArray(results.data) && (
            <p className="muted record-page-status">
              {i18n._('No results for {searchedText}.', { searchedText })}
            </p>
          )}
          {results?.status === 'loaded' && isNonEmptyArray(results.data) && (
            <div className="search-results">
              {results.data.map((record) => (
                <RecordRow
                  key={`${record.objectName}/${record.id}`}
                  record={record}
                  onOpen={openRecord}
                />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
