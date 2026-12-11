import { useLingui } from '@lingui/react/macro';
import { Fragment, type ReactNode, useId } from 'react';
import { isDefined } from 'twenty-shared/utils';
import { LightIconButton } from 'twenty-ui/components/input';
import { Dropdown } from 'twenty-ui/components/navigation';
import { IconDotsVertical } from 'twenty-ui/icon';

import { DropdownContent } from '@/ui/layout/dropdown/components/DropdownContent';
import { DropdownRoot } from '@/ui/layout/dropdown/components/DropdownRoot';

type EmailBodyOptionsMenuProps = {
  sections: ReactNode[];
};

export const EmailBodyOptionsMenu = ({
  sections,
}: EmailBodyOptionsMenuProps) => {
  const { t } = useLingui();
  const instanceId = useId();

  const shownSections = sections.filter(
    (section) => isDefined(section) && section !== false,
  );

  if (shownSections.length === 0) {
    return null;
  }

  return (
    <DropdownRoot dropdownId={`email-body-options-${instanceId}`} type="menu">
      <Dropdown.Trigger
        render={
          <LightIconButton
            aria-label={t`Email body options`}
            emphasis="subtle"
            size="sm"
          >
            <IconDotsVertical />
          </LightIconButton>
        }
      />
      <DropdownContent align="end">
        {shownSections.map((section, index) => (
          <Fragment key={index}>
            {index > 0 && <Dropdown.Separator />}
            {section}
          </Fragment>
        ))}
      </DropdownContent>
    </DropdownRoot>
  );
};
