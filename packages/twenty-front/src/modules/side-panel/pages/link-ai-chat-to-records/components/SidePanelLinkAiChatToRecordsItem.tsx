import { ListItemButton } from 'twenty-ui/components/navigation';

import { useObjectMetadataItems } from '@/object-metadata/hooks/useObjectMetadataItems';
import { getAvatarShape } from '@/object-metadata/utils/getAvatarShape';
import { RecordAvatar } from '@/object-record/components/RecordAvatar';
import { type RecordAvatarGlyph } from '@/object-record/types/RecordAvatarGlyph';
import { useSidePanelListItemFocus } from '@/side-panel/hooks/useSidePanelListItemFocus';

type SidePanelLinkAiChatToRecordsItemProps = {
  recordId: string;
  objectNameSingular: string;
  objectLabelSingular: string;
  label: string;
  imageUrl?: string | null;
  avatarGlyph?: RecordAvatarGlyph;
  isLinked: boolean;
  onToggle: () => void;
};

export const SidePanelLinkAiChatToRecordsItem = ({
  recordId,
  objectNameSingular,
  objectLabelSingular,
  label,
  imageUrl,
  avatarGlyph,
  isLinked,
  onToggle,
}: SidePanelLinkAiChatToRecordsItemProps) => {
  const { objectMetadataItems } = useObjectMetadataItems();
  const { nativeItemRef, isSelectedItemId, handleFocus } =
    useSidePanelListItemFocus(recordId);

  return (
    <ListItemButton
      ref={nativeItemRef}
      indicator="checkbox"
      selected={isLinked}
      focused={isSelectedItemId}
      startIcon={
        <RecordAvatar
          recordChipData={{
            recordId,
            name: label,
            avatarShape: getAvatarShape(
              objectMetadataItems.find(
                ({ nameSingular }) => nameSingular === objectNameSingular,
              ),
            ),
            avatarUrl: imageUrl ?? '',
            avatarGlyph,
          }}
          size="md"
        />
      }
      description={objectLabelSingular}
      aria-pressed={isLinked}
      onClick={onToggle}
      onFocus={handleFocus}
    >
      {label}
    </ListItemButton>
  );
};
