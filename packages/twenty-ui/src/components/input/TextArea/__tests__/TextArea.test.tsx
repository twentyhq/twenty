import { runComponentConformance } from '@test-utilities/conformance/runComponentConformance';

import { TextArea } from '../TextArea';

runComponentConformance({
  name: 'TextArea',
  element: <TextArea label="Notes" />,
  refInstanceOf: HTMLTextAreaElement,
  renderPropTagName: 'textarea',
});
