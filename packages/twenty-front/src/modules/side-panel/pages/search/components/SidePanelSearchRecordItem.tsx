import { useCloseCommandMenu } from '@/command-menu-item/hooks/useCloseCommandMenu';
import { CommandMenuItem } from '@/command-menu/components/CommandMenuItem';
import { RecordAvatar } from '@/object-record/components/RecordAvatar';
import { useOpenRecordInSidePanel } from '@/side-panel/hooks/useOpenRecordInSidePanel';
import { type SearchResultItem } from '@/side-panel/pages/search/types/SearchResultItem';
import { SelectableListItem } from '@/ui/layout/selectable-list/components/SelectableListItem';
import { ListItemIconContainer } from '@/ui/navigation/list-item/components/ListItemIconContainer';
import { type Ref } from 'react';
import { useNavigate } from 'react-router-dom';
import { AppPath, StandardObjectNameSingular } from 'twenty-shared/types';
import { getAppPath } from 'twenty-shared/utils';

type SidePanelSearchRecordItemProps = {
  item: SearchResultItem;
  anchorRef?: Ref<HTMLDivElement>;
  shouldDisplayObjectLabel?: boolean;
};

export const SidePanelSearchRecordItem = ({
  item,
  anchorRef,
  shouldDisplayObjectLabel = true,
}: SidePanelSearchRecordItemProps) => {
  const { openRecordInSidePanel } = useOpenRecordInSidePanel();
  const { closeCommandMenu } = useCloseCommandMenu();
  const navigate = useNavigate();

  const isTaskOrNote = [
    StandardObjectNameSingular.Task,
    StandardObjectNameSingular.Note,
  ].includes(item.objectNameSingular as StandardObjectNameSingular);

  const handleClick = () => {
    if (isTaskOrNote) {
      openRecordInSidePanel({
        recordId: item.recordId,
        objectNameSingular:
          item.objectNameSingular as StandardObjectNameSingular,
      });
    } else {
      closeCommandMenu();
      navigate(
        getAppPath(AppPath.RecordShowPage, {
          objectNameSingular: item.objectNameSingular,
          objectRecordId: item.recordId,
        }),
      );
    }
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
              <RecordAvatar
                recordChipData={{
                  recordId: item.recordId,
                  name: item.label,
                  avatarShape: item.avatarShape,
                  avatarUrl: item.imageUrl ?? '',
                  avatarGlyph: item.avatarGlyph,
                }}
                size="md"
              />
            </ListItemIconContainer>
          }
        />
      </div>
    </SelectableListItem>
  );
};
