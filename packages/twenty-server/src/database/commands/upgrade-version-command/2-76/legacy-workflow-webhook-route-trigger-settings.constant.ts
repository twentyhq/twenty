import { type TriggerSettings } from 'twenty-shared/application';
import { HTTPMethod } from 'twenty-shared/types';

// A webhook is called at the address of its workflow, which serves both methods to anyone, whatever the trigger states
export const LEGACY_WORKFLOW_WEBHOOK_ROUTE_TRIGGER_SETTINGS: TriggerSettings<'ROUTE'> =
  { httpMethods: [HTTPMethod.GET, HTTPMethod.POST], isAuthRequired: false };
