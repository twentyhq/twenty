import { styled } from '@linaria/react';
import { isDefined, isNonEmptyArray } from 'twenty-shared/utils';
import { LightIconButton } from 'twenty-ui/components/input';
import { IconEye, IconPencil, IconTrash } from 'twenty-ui/icon';
import { ListItem } from 'twenty-ui/primitives/navigation';
import { themeCssVariables } from 'twenty-ui/theme';

import { SectionListCard } from '@/ui/layout/section-list/components/SectionListCard';
import { type SectionListItem } from '@/ui/layout/section-list/types/SectionListItem';
import { ListItemIconContainer } from '@/ui/navigation/list-item/components/ListItemIconContainer';

const StyledEmptyMessage = styled.span`
  color: ${themeCssVariables.font.color.tertiary};
  line-height: ${themeCssVariables.spacing[8]};
  padding: 0 ${themeCssVariables.spacing[1]};
`;

type SectionListProps = {
  items: SectionListItem[];
  emptyMessage: string;
};

export const SectionList = ({ items, emptyMessage }: SectionListProps) => {
  if (!isNonEmptyArray(items)) {
    return (
      <SectionListCard>
        <StyledEmptyMessage>{emptyMessage}</StyledEmptyMessage>
      </SectionListCard>
    );
  }

  return (
    <SectionListCard>
      {items.map((item) => (
        <ListItem
          key={item.id}
          startIcon={<ListItemIconContainer>{item.icon}</ListItemIconContainer>}
          description={item.description}
          actionsPlacement="end"
          actions={
            (isDefined(item.leadingAction) ||
              isDefined(item.view) ||
              isDefined(item.edit) ||
              isDefined(item.remove)) && (
              <>
                {item.leadingAction}
                {isDefined(item.view) && (
                  <LightIconButton
                    aria-label={item.view.label}
                    onClick={item.view.onClick}
                  >
                    <IconEye />
                  </LightIconButton>
                )}
                {isDefined(item.edit) && (
                  <LightIconButton
                    aria-label={item.edit.label}
                    onClick={item.edit.onClick}
                  >
                    <IconPencil />
                  </LightIconButton>
                )}
                {isDefined(item.remove) && (
                  <LightIconButton
                    aria-label={item.remove.label}
                    onClick={item.remove.onClick}
                  >
                    <IconTrash />
                  </LightIconButton>
                )}
              </>
            )
          }
        >
          {item.label}
        </ListItem>
      ))}
    </SectionListCard>
  );
};
