import { runComponentConformance } from '@test-utilities/conformance/runComponentConformance';

import { TextInput } from '../TextInput';

runComponentConformance({
  name: 'TextInput',
  element: <TextInput label="Email" />,
  refInstanceOf: HTMLInputElement,
  renderPropTagName: 'input',
});
