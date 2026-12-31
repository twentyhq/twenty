import { useCloseCommandMenu } from '@/command-menu-item/hooks/useCloseCommandMenu';
import { CommandMenuItem } from '@/command-menu/components/CommandMenuItem';
import { useOpenRecordShowPage } from '@/object-record/record-index/hooks/useOpenRecordShowPage';
import { type SearchResultItem } from '@/side-panel/pages/search/types/SearchResultItem';
import { SelectableListItem } from '@/ui/layout/selectable-list/components/SelectableListItem';
import { ListItemIconContainer } from '@/ui/navigation/list-item/components/ListItemIconContainer';
import { type Ref } from 'react';
import { useNavigate } from 'react-router-dom';
import { AppPath, StandardObjectNameSingular } from 'twenty-shared/types';
import { getAppPath } from 'twenty-shared/utils';
import { Avatar } from 'twenty-ui/primitives/data-display';
import { getAbsoluteImageUrl } from '~/utils/image/getAbsoluteImageUrl';

export type SidePanelSearchRecordItemContentProps = {
  item: SearchResultItem;
  anchorRef?: Ref<HTMLDivElement>;
  shouldDisplayObjectLabel?: boolean;
};

export const SidePanelSearchRecordItemContent = ({
  item,
  anchorRef,
  shouldDisplayObjectLabel = true,
}: SidePanelSearchRecordItemContentProps) => {
  const { openRecordShowPage } = useOpenRecordShowPage();
  const { closeCommandMenu } = useCloseCommandMenu();
  const navigate = useNavigate();

  const isTaskOrNote =
    item.objectNameSingular === StandardObjectNameSingular.Task ||
    item.objectNameSingular === StandardObjectNameSingular.Note;

  const handleClick = () => {
    closeCommandMenu();

    if (isTaskOrNote) {
      openRecordShowPage({
        recordId: item.recordId,
        objectNameSingular: item.objectNameSingular,
        shouldOpenBesideCurrentPage: true,
      });

      return;
    }

    navigate(
      getAppPath(AppPath.RecordShowPage, {
        objectNameSingular: item.objectNameSingular,
        objectRecordId: item.recordId,
      }),
    );
  };

  return (
    <SelectableListItem itemId={item.id} onEnter={handleClick}>
      <div ref={anchorRef}>
        <CommandMenuItem
          id={item.id}
          label={item.label}
          description={shouldDisplayObjectLabel ? item.objectLabel : undefined}
          onClick={handleClick}
          LeftComponent={
            <ListItemIconContainer>
              <Avatar
                shape={item.avatarShape}
                src={getAbsoluteImageUrl(item.imageUrl)}
                colorSeed={item.recordId}
                name={item.label}
              />
            </ListItemIconContainer>
          }
        />
      </div>
    </SelectableListItem>
  );
};
