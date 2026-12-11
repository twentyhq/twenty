import { runComponentConformance } from '@test-utilities/conformance/runComponentConformance';

import { SelectInput } from '../SelectInput';

runComponentConformance({
  name: 'SelectInput',
  element: (
    <SelectInput
      label="Priority"
      options={[{ value: 'normal', label: 'Normal' }]}
    />
  ),
  refInstanceOf: HTMLButtonElement,
  renderPropTagName: 'button',
});
