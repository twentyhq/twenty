import { parseWorkflowCodeFieldsDynamicEnumCallToAction } from '@/workflow/workflow-steps/workflow-actions/code-action/utils/parseWorkflowCodeFieldsDynamicEnumCallToAction';

describe('parseWorkflowCodeFieldsDynamicEnumCallToAction', () => {
  it('should keep the label, the icon and an in-app target', () => {
    expect(
      parseWorkflowCodeFieldsDynamicEnumCallToAction({
        label: 'Add account',
        icon: 'IconPlug',
        target: '/settings/app-preferences/app-id',
        extra: true,
      }),
    ).toEqual({
      label: 'Add account',
      icon: 'IconPlug',
      target: '/settings/app-preferences/app-id',
    });
  });

  it('should leave out an icon that is not a name', () => {
    expect(
      parseWorkflowCodeFieldsDynamicEnumCallToAction({
        label: 'Add account',
        icon: 42,
        target: '/settings',
      }),
    ).toEqual({ label: 'Add account', target: '/settings' });
  });

  it.each([
    'https://example.com/settings',
    '//example.com/settings',
    '/\\example.com/settings',
    'settings/app-preferences',
    '',
  ])('should drop a call to action whose target is %j', (target) => {
    expect(
      parseWorkflowCodeFieldsDynamicEnumCallToAction({
        label: 'Add account',
        target,
      }),
    ).toBeNull();
  });

  it('should drop a call to action without a label or that is not an object', () => {
    expect(
      parseWorkflowCodeFieldsDynamicEnumCallToAction({ target: '/settings' }),
    ).toBeNull();
    expect(
      parseWorkflowCodeFieldsDynamicEnumCallToAction({
        label: '',
        target: '/settings',
      }),
    ).toBeNull();
    expect(
      parseWorkflowCodeFieldsDynamicEnumCallToAction('/settings'),
    ).toBeNull();
    expect(
      parseWorkflowCodeFieldsDynamicEnumCallToAction(undefined),
    ).toBeNull();
  });
});
