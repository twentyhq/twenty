import { getPrimitiveNames } from '../../.storybook/madeOf';
import { getStorybookClassName } from '../getStorybookClassName';

describe('Storybook primitive styles', () => {
  it('groups nested styles by primitive and only reports classes in the canvas', () => {
    const canvas = document.createElement('div');
    const field = document.createElement('label');
    const button = document.createElement('button');

    field.className = getStorybookClassName(
      'label',
      'primitives/input/Field/internal/FieldLabel.module.scss',
    );
    button.className = getStorybookClassName(
      'root',
      'primitives/input/Button/Button.module.scss',
    );
    canvas.append(field, button, button.cloneNode());

    expect(getPrimitiveNames(canvas)).toEqual(['Button', 'Field']);

    field.className = '';
    expect(getPrimitiveNames(canvas)).toEqual(['Button']);
  });

  it('ignores component and story styles with similar names', () => {
    const canvas = document.createElement('div');
    const element = document.createElement('span');

    element.classList.add(
      getStorybookClassName(
        'button',
        'components/input/MainButton/MainButton.module.scss',
      ),
      getStorybookClassName(
        'button',
        'primitives/input/Button/__stories__/Demo.module.scss',
      ),
    );
    canvas.append(element);

    expect(getPrimitiveNames(canvas)).toEqual([]);
  });

  it('keeps classes with the same local name distinct across files', () => {
    const label = getStorybookClassName(
      'root',
      'primitives/input/Field/internal/FieldLabel.module.scss',
    );
    const error = getStorybookClassName(
      'root',
      'primitives/input/Field/internal/FieldError.module.scss',
    );

    expect(label).not.toEqual(error);
  });
});
