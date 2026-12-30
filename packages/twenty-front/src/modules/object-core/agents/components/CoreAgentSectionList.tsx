import { styled } from '@linaria/react';
import { isDefined, isNonEmptyArray } from 'twenty-shared/utils';
import { LightIconButton } from 'twenty-ui/components/input';
import { IconPencil, IconTrash } from 'twenty-ui/icon';
import { ListItem } from 'twenty-ui/primitives/navigation';
import { themeCssVariables } from 'twenty-ui/theme';

import { CoreAgentSectionCard } from '@/object-core/agents/components/CoreAgentSectionCard';
import { type CoreAgentSectionListItem } from '@/object-core/agents/types/CoreAgentSectionListItem';
import { ListItemIconContainer } from '@/ui/navigation/list-item/components/ListItemIconContainer';

const StyledEmptyMessage = styled.span`
  color: ${themeCssVariables.font.color.tertiary};
  line-height: ${themeCssVariables.spacing[8]};
  padding: 0 ${themeCssVariables.spacing[1]};
`;

type CoreAgentSectionListProps = {
  items: CoreAgentSectionListItem[];
  emptyMessage: string;
};

export const CoreAgentSectionList = ({
  items,
  emptyMessage,
}: CoreAgentSectionListProps) => {
  if (!isNonEmptyArray(items)) {
    return (
      <CoreAgentSectionCard>
        <StyledEmptyMessage>{emptyMessage}</StyledEmptyMessage>
      </CoreAgentSectionCard>
    );
  }

  return (
    <CoreAgentSectionCard>
      {items.map((item) => (
        <ListItem
          key={item.id}
          startIcon={<ListItemIconContainer>{item.icon}</ListItemIconContainer>}
          description={item.description}
          actionsPlacement="end"
          actions={
            (isDefined(item.leadingAction) ||
              isDefined(item.edit) ||
              isDefined(item.remove)) && (
              <>
                {item.leadingAction}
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
    </CoreAgentSectionCard>
  );
};
