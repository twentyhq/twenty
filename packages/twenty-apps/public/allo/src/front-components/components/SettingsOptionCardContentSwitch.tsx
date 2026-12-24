import { useId } from 'react';
import { type IconComponent } from 'twenty-ui/icon';
import { Switch } from 'twenty-ui/primitives/input';
import { Card } from 'twenty-ui/primitives/surfaces';
import { Text } from 'twenty-ui/primitives/typography';

import {
  StyledSettingsCardControlContainer,
  StyledSettingsCardIcon,
  StyledSettingsCardRow,
  StyledSettingsCardTextContainer,
} from 'src/front-components/components/SettingsCardContentBase';
import { SettingsOptionIconCustomizer } from 'src/front-components/components/SettingsOptionIconCustomizer';

type SettingsOptionCardContentSwitchProps = {
  Icon: IconComponent;
  title: string;
  description: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
};

export const SettingsOptionCardContentSwitch = ({
  Icon,
  title,
  description,
  checked,
  onChange,
}: SettingsOptionCardContentSwitchProps) => {
  const switchId = useId();
  const titleId = `${switchId}-title`;
  const descriptionId = `${switchId}-description`;

  return (
    <Card.Content>
      <Card.Action
        render={<label htmlFor={switchId} aria-labelledby={titleId} />}
      />
      <StyledSettingsCardRow>
        <StyledSettingsCardIcon>
          <SettingsOptionIconCustomizer Icon={Icon} />
        </StyledSettingsCardIcon>
        <StyledSettingsCardTextContainer>
          <Text id={titleId} weight="medium" color="primary">
            {title}
          </Text>
          <Text id={descriptionId} size="sm" color="secondary">
            {description}
          </Text>
        </StyledSettingsCardTextContainer>
        <Card.Control render={<StyledSettingsCardControlContainer />}>
          <Switch
            id={switchId}
            aria-labelledby={titleId}
            aria-describedby={descriptionId}
            checked={checked}
            onCheckedChange={onChange}
            size="sm"
          />
        </Card.Control>
      </StyledSettingsCardRow>
    </Card.Content>
  );
};
