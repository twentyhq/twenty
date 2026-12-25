import {
  getPrimitiveHighlightSelector,
  getPrimitiveNames,
} from '../.storybook/madeOf';
import { getStorybookClassName } from './getStorybookClassName';

describe('Storybook primitive styles', () => {
  it('groups nested styles by primitive and only reports classes in the canvas', () => {
    const canvas = document.createElement('div');
    const field = document.createElement('label');
    const button = document.createElement('button');

    field.className = getStorybookClassName({
      localName: 'label',
      relativePath: 'primitives/input/Field/internal/FieldLabel.module.scss',
    });
    button.className = getStorybookClassName({
      localName: 'root',
      relativePath: 'primitives/input/Button/Button.module.scss',
    });
    canvas.append(field, button, button.cloneNode());

    expect(getPrimitiveNames(canvas)).toEqual(['Button', 'Field']);

    field.className = '';
    expect(getPrimitiveNames(canvas)).toEqual(['Button']);
  });

  it('highlights only the outermost matching primitive in the story', () => {
    const preview = document.createElement('div');
    const canvas = document.createElement('div');
    canvas.id = 'storybook-root';
    const field = document.createElement('div');
    const label = document.createElement('label');
    const other = document.createElement('div');

    field.className =
      'custom ' +
      getStorybookClassName({
        localName: 'root',
        relativePath: 'primitives/input/Field/Field.module.scss',
      });
    label.className = getStorybookClassName({
      localName: 'label',
      relativePath: 'primitives/input/Field/internal/FieldLabel.module.scss',
    });
    other.className = getStorybookClassName({
      localName: 'root',
      relativePath: 'primitives/input/Fieldset/Fieldset.module.scss',
    });
    field.append(label);
    canvas.append(field, other);
    preview.append(canvas, field.cloneNode(true));

    const selector = getPrimitiveHighlightSelector('Field');

    expect(Array.from(preview.querySelectorAll(selector))).toEqual([field]);
  });

  it('ignores component and story styles with similar names', () => {
    const canvas = document.createElement('div');
    const element = document.createElement('span');

    element.classList.add(
      getStorybookClassName({
        localName: 'button',
        relativePath: 'components/input/MainButton/MainButton.module.scss',
      }),
      getStorybookClassName({
        localName: 'button',
        relativePath: 'primitives/input/Button/__stories__/Demo.module.scss',
      }),
    );
    canvas.append(element);

    expect(getPrimitiveNames(canvas)).toEqual([]);
  });

  it('keeps classes with the same local name distinct across files', () => {
    const label = getStorybookClassName({
      localName: 'root',
      relativePath: 'primitives/input/Field/internal/FieldLabel.module.scss',
    });
    const error = getStorybookClassName({
      localName: 'root',
      relativePath: 'primitives/input/Field/internal/FieldError.module.scss',
    });

    expect(label).not.toEqual(error);
  });
});
