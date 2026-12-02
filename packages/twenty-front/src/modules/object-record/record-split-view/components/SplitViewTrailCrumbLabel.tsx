import { styled } from '@linaria/react';
import { matchPath } from 'react-router-dom';
import { AppPath } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { ObjectMetadataIcon } from '@/object-metadata/components/ObjectMetadataIcon';
import { objectMetadataItemFamilySelector } from '@/object-metadata/states/objectMetadataItemFamilySelector';
import { SplitViewTrailRecordName } from '@/object-record/record-split-view/components/SplitViewTrailRecordName';
import { getSplitViewPaneLocationFromTo } from '@/object-record/record-split-view/utils/getSplitViewPaneLocationFromTo';
import { getSplitViewPaneObjectName } from '@/object-record/record-split-view/utils/getSplitViewPaneObjectName';
import { useAtomFamilySelectorValue } from '@/ui/utilities/state/jotai/hooks/useAtomFamilySelectorValue';

const StyledCrumbIcon = styled.span`
  display: flex;
  flex-shrink: 0;
  opacity: 0.64;
`;

const StyledCrumbName = styled.span`
  overflow: hidden;
  text-overflow: ellipsis;
`;

type SplitViewTrailCrumbLabelProps = {
  path: string;
};

export const SplitViewTrailCrumbLabel = ({
  path,
}: SplitViewTrailCrumbLabelProps) => {
  const { pathname } = getSplitViewPaneLocationFromTo(path);
  const paneObjectName = getSplitViewPaneObjectName(pathname);

  const objectMetadataItem = useAtomFamilySelectorValue(
    objectMetadataItemFamilySelector,
    paneObjectName ?? { objectName: '', objectNameType: 'plural' },
  );

  if (!isDefined(objectMetadataItem)) {
    return null;
  }

  const objectRecordId = matchPath(AppPath.RecordShowPage, pathname)?.params
    .objectRecordId;

  return (
    <>
      <StyledCrumbIcon>
        <ObjectMetadataIcon objectMetadataItem={objectMetadataItem} />
      </StyledCrumbIcon>
      <StyledCrumbName>
        {isDefined(objectRecordId) ? (
          <SplitViewTrailRecordName
            objectMetadataItem={objectMetadataItem}
            objectRecordId={objectRecordId}
          />
        ) : (
          objectMetadataItem.labelPlural
        )}
      </StyledCrumbName>
    </>
  );
};
