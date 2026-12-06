import { defineFrontComponent } from 'twenty-sdk/define';

import { VIEW_CARD_FRONT_COMPONENT_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { ViewCard } from 'src/front-components/components/ViewCard';

export default defineFrontComponent({
  universalIdentifier: VIEW_CARD_FRONT_COMPONENT_UNIVERSAL_IDENTIFIER,
  name: 'View card',
  description:
    'Shows the first records of a view as its table does, loaded with the access of the member reading it.',
  component: ViewCard,
});
