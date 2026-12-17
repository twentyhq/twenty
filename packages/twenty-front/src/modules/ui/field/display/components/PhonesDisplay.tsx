import { useLingui } from '@lingui/react/macro';
import { createPhonesFromFieldValue } from '@/object-record/record-field/ui/meta-types/input/utils/phonesUtils';
import { FieldCategoryIcon } from '@/object-record/record-field/ui/components/FieldCategoryIcon';
import { type FieldPhonesValue } from '@/object-record/record-field/ui/types/FieldMetadata';
import { type FieldMetadataCategoryOption } from 'twenty-shared/types';
import { OverflowingList } from 'twenty-ui/components/layout';
import { styled } from '@linaria/react';
import { parsePhoneNumber } from 'libphonenumber-js';
import React, { useMemo } from 'react';
import { isDefined } from 'twenty-shared/utils';
import { ChipLink } from 'twenty-ui/components/data-display';

type PhonesDisplayProps = {
  value?: FieldPhonesValue;
  categories?: FieldMetadataCategoryOption[] | null;
  isFocused?: boolean;
  onPhoneNumberClick?: (
    phoneNumber: string,
    event: React.MouseEvent<HTMLElement>,
  ) => void;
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

export const PhonesDisplay = ({
  value,
  categories,
  isFocused,
  onPhoneNumberClick,
}: PhonesDisplayProps) => {
  const { t } = useLingui();

  const phones = useMemo(() => {
    if (!isDefined(value)) {
      return [];
    }

    return createPhonesFromFieldValue(value);
  }, [value]);
  const renderCategoryIcon = (categoryValue?: string | null) => {
    const category = categories?.find(({ value }) => value === categoryValue);

    return isDefined(category) ? (
      <FieldCategoryIcon category={category} size="sm" />
    ) : undefined;
  };

  const parsePhoneNumberOrReturnInvalidValue = (number: string) => {
    try {
      return { parsedPhone: parsePhoneNumber(number) };
    } catch {
      return { invalidPhone: number };
    }
  };

  return isFocused ? (
    <OverflowingList overflowLabel={t`Show all items`} showOverflowCount>
      {phones.map(({ number, callingCode, category }, index) => {
        const { parsedPhone, invalidPhone } =
          parsePhoneNumberOrReturnInvalidValue(callingCode + number);
        const URI = parsedPhone?.getURI();
        return (
          <ChipLink
            key={index}
            href={URI || ''}
            dir="ltr"
            startElement={renderCategoryIcon(category)}
            onClick={(event) =>
              onPhoneNumberClick?.(callingCode + number, event)
            }
          >
            {parsedPhone ? parsedPhone.formatInternational() : invalidPhone}
          </ChipLink>
        );
      })}
    </OverflowingList>
  ) : (
    <StyledContainer>
      {phones.map(({ number, callingCode, category }, index) => {
        const { parsedPhone, invalidPhone } =
          parsePhoneNumberOrReturnInvalidValue(callingCode + number);
        const URI = parsedPhone?.getURI();
        return (
          <ChipLink
            key={index}
            href={URI || ''}
            dir="ltr"
            startElement={renderCategoryIcon(category)}
            onClick={(event) =>
              onPhoneNumberClick?.(callingCode + number, event)
            }
          >
            {parsedPhone ? parsedPhone.formatInternational() : invalidPhone}
          </ChipLink>
        );
      })}
    </StyledContainer>
  );
};
