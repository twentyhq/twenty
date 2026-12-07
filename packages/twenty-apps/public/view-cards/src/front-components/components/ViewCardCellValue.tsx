import { useTranslate } from 'twenty-sdk/front-component';
import {
  AutoLinkText,
  BooleanValue,
  ChipLink,
} from 'twenty-ui/components/data-display';
import { Tag } from 'twenty-ui/primitives/data-display';
import { OverflowingTextWithTooltip } from 'twenty-ui/primitives/typography';
import { parseThemeColor } from 'twenty-ui/utilities';

import { ViewCardOverflowList } from 'src/front-components/components/ViewCardOverflowList';
import { ViewCardRating } from 'src/front-components/components/ViewCardRating';
import { ViewCardRecordChip } from 'src/front-components/components/ViewCardRecordChip';
import { type FieldDisplayValue } from 'src/front-components/types/field-display-value.type';

type ViewCardCellValueProps = {
  displayValue: FieldDisplayValue;
};

export const ViewCardCellValue = ({ displayValue }: ViewCardCellValueProps) => {
  const { t } = useTranslate();

  switch (displayValue.kind) {
    case 'empty':
      return null;
    case 'text':
      return (
        <OverflowingTextWithTooltip
          text={<AutoLinkText>{displayValue.text}</AutoLinkText>}
          tooltipContent={displayValue.text}
        />
      );
    case 'boolean':
      return (
        <BooleanValue
          value={displayValue.value}
          trueLabel={t('True')}
          falseLabel={t('False')}
        />
      );
    case 'links':
      return (
        <ViewCardOverflowList
          items={displayValue.links.map((link) => (
            <ChipLink key={link.href} href={link.href}>
              {link.label}
            </ChipLink>
          ))}
        />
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
