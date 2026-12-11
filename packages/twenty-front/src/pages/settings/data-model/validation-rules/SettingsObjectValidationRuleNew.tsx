import { useParams } from 'react-router-dom';
import { isDefined } from 'twenty-shared/utils';

import { useFilteredObjectMetadataItems } from '@/object-metadata/hooks/useFilteredObjectMetadataItems';
import { SettingsValidationRuleCreateForm } from '@/validation-rules/components/SettingsValidationRuleCreateForm';
import { useHasValidationRulesEntitlement } from '@/validation-rules/hooks/useHasValidationRulesEntitlement';
import { NotFound } from '~/pages/not-found/NotFound';

export const SettingsObjectValidationRuleNew = () => {
  const hasValidationRulesEntitlement = useHasValidationRulesEntitlement();
  const { objectNamePlural = '' } = useParams();
  const { findObjectMetadataItemByNamePlural } =
    useFilteredObjectMetadataItems();
  const objectMetadataItem =
    findObjectMetadataItemByNamePlural(objectNamePlural);

  if (!hasValidationRulesEntitlement || !isDefined(objectMetadataItem)) {
    return <NotFound />;
  }

  return (
    <SettingsValidationRuleCreateForm objectMetadataItem={objectMetadataItem} />
  );
};
