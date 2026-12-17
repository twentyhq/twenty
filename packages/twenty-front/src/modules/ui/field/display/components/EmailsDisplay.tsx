import { useLingui } from '@lingui/react/macro';
import React, { useMemo } from 'react';

import { FieldCategoryIcon } from '@/object-record/record-field/ui/components/FieldCategoryIcon';
import { createEmailsFromFieldValue } from '@/object-record/record-field/ui/meta-types/input/utils/createEmailsFromFieldValue';
import { type FieldEmailsValue } from '@/object-record/record-field/ui/types/FieldMetadata';
import { type FieldMetadataCategoryOption } from 'twenty-shared/types';
import { OverflowingList } from 'twenty-ui/components/layout';
import { styled } from '@linaria/react';
import { isDefined } from 'twenty-shared/utils';
import { ChipLink } from 'twenty-ui/components/data-display';

type EmailsDisplayProps = {
  value?: FieldEmailsValue;
  categories?: FieldMetadataCategoryOption[] | null;
  isFocused?: boolean;
  onEmailClick?: (email: string, event: React.MouseEvent<HTMLElement>) => void;
};

const StyledContainer = styled.div`
  align-items: center;
  display: flex;
  gap: 4px;
  justify-content: flex-start;

  max-width: 100%;

  overflow: hidden;

  width: 100%;
`;

export const EmailsDisplay = ({
  value,
  categories,
  isFocused,
  onEmailClick,
}: EmailsDisplayProps) => {
  const { t } = useLingui();

  const emails = useMemo(() => createEmailsFromFieldValue(value), [value]);

  const renderCategoryIcon = (categoryValue?: string | null) => {
    const category = categories?.find(
      ({ value: currentValue }) => currentValue === categoryValue,
    );

    return isDefined(category) ? (
      <FieldCategoryIcon category={category} size="sm" />
    ) : undefined;
  };

  return isFocused ? (
    <OverflowingList overflowLabel={t`Show all items`} showOverflowCount>
      {emails.map(({ email, category }, index) => (
        <ChipLink
          key={index}
          href={`mailto:${email}`}
          onClick={(event) => onEmailClick?.(email, event)}
          startElement={renderCategoryIcon(category)}
        >
          {email}
        </ChipLink>
      ))}
    </OverflowingList>
  ) : (
    <StyledContainer>
      {emails.map(({ email, category }, index) => (
        <ChipLink
          key={index}
          href={`mailto:${email}`}
          onClick={(event) => onEmailClick?.(email, event)}
          startElement={renderCategoryIcon(category)}
        >
          {email}
        </ChipLink>
      ))}
    </StyledContainer>
  );
};
