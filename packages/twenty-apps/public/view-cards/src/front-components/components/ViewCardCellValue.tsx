import styled from '@emotion/styled';
import { useTranslate } from 'twenty-sdk/front-component';
import { IconCheck, IconX } from 'twenty-ui/icon';
import { Tag } from 'twenty-ui/primitives/data-display';
import { OverflowingTextWithTooltip } from 'twenty-ui/primitives/typography';
import { THEME_COMMON, themeCssVariables } from 'twenty-ui/theme';
import { parseThemeColor } from 'twenty-ui/utilities';

import { ViewCardOverflowList } from 'src/front-components/components/ViewCardOverflowList';
import { ViewCardRating } from 'src/front-components/components/ViewCardRating';
import { ViewCardRecordChip } from 'src/front-components/components/ViewCardRecordChip';
import { type FieldDisplayValue } from 'src/front-components/types/field-display-value.type';

type ViewCardCellValueProps = {
  displayValue: FieldDisplayValue;
};

const StyledBoolean = styled.span`
  align-items: center;
  display: flex;
  gap: ${() => themeCssVariables.spacing[1]};
`;

export const ViewCardCellValue = ({ displayValue }: ViewCardCellValueProps) => {
  const { t } = useTranslate();

  switch (displayValue.kind) {
    case 'empty':
      return null;
    case 'text':
      return <OverflowingTextWithTooltip text={displayValue.text} />;
    case 'boolean':
      return (
        <StyledBoolean>
          {displayValue.value ? (
            <IconCheck size={THEME_COMMON.icon.size.sm} />
          ) : (
            <IconX size={THEME_COMMON.icon.size.sm} />
          )}
          {displayValue.value ? t('True') : t('False')}
        </StyledBoolean>
      );
    case 'tags':
      return (
        <ViewCardOverflowList
          items={displayValue.tags.map((tag) => (
            <Tag key={tag.label} color={parseThemeColor(tag.color)}>
              {tag.label}
            </Tag>
          ))}
        />
      );
    case 'records':
      return (
        <ViewCardOverflowList
          items={displayValue.records.map((record) => (
            <ViewCardRecordChip
              key={record.recordId}
              record={record}
              variant="soft"
            />
          ))}
        />
      );
    case 'rating':
      return (
        <ViewCardRating
          value={displayValue.value}
          maximum={displayValue.maximum}
        />
      );
  }
};
