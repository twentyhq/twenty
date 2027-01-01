import { useCampaignVariables } from '@/activities/emails/hooks/useCampaignVariables';
import { activeEmailCampaignIdState } from '@/activities/emails/states/activeEmailCampaignIdState';
import { activeEmailEditorState } from '@/activities/emails/states/activeEmailEditorState';
import { findCampaignTemplateVariableFallbacksByName } from '@/activities/emails/utils/findCampaignTemplateVariableFallbacksByName';
import { recordStoreFamilySelector } from '@/object-record/record-store/states/selectors/recordStoreFamilySelector';
import { useAtomFamilySelectorValue } from '@/ui/utilities/state/jotai/hooks/useAtomFamilySelectorValue';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { isString } from '@sniptt/guards';
import { formatTemplateVariableWithFallback } from 'twenty-shared/utils';

export const useCampaignEmailEditorVariables = () => {
  const variables = useCampaignVariables();
  const activeEmailCampaignId = useAtomStateValue(activeEmailCampaignIdState);
  const activeEmailEditor = useAtomStateValue(activeEmailEditorState);
  const subject = useAtomFamilySelectorValue(recordStoreFamilySelector, {
    recordId: activeEmailCampaignId ?? '',
    fieldName: 'subject',
  });

  const findExistingFallbacksByName = () =>
    findCampaignTemplateVariableFallbacksByName({
      subject: isString(subject) ? subject : null,
      activeEmailEditor,
    });

  const formatTemplateVariableWithExistingFallback = (name: string) =>
    formatTemplateVariableWithFallback({
      name,
      fallback: findExistingFallbacksByName().get(name),
    });

  const listVariablesWithExistingFallback = () => {
    const existingFallbacksByName = findExistingFallbacksByName();

    return variables.map(({ label, name }) => ({
      label,
      name,
      rawTemplateVariable: formatTemplateVariableWithFallback({
        name,
        fallback: existingFallbacksByName.get(name),
      }),
    }));
  };

  return {
    variables,
    formatTemplateVariableWithExistingFallback,
    listVariablesWithExistingFallback,
  };
};
