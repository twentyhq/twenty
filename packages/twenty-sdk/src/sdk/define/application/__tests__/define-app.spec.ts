import {
  type ApplicationFreeUsage,
  MAX_APPLICATION_BILLING_PRICE_AMOUNT_CENTS,
  MAX_RECURRING_CHARGE_MICRO_CREDITS_PER_UNIT,
  TWENTY_PUBLIC_APP_UNIVERSAL_IDENTIFIERS,
} from 'twenty-shared/application';
import { MAX_ALLOWED_IFRAME_ORIGINS } from 'twenty-shared/constants';
import { FieldMetadataType } from 'twenty-shared/types';

import { defineApplication } from '@/sdk/define';

describe('defineApplication', () => {
  it('should return successful validation result when valid', () => {
    const config = {
      universalIdentifier: 'a9faf5f8-cf7e-4f24-9d37-fd523c30febe',
      displayName: 'My App',
      description: 'My app description',
      defaultRoleUniversalIdentifier: '68bb56f3-8300-4cb5-8cc3-8da9ee66f1b2',
    };

    const result = defineApplication(config);

    expect(result.success).toBe(true);
    expect(result.config).toEqual({
      ...config,
      logo: undefined,
      galleryImages: [],
    });
    expect(result.errors).toEqual([]);
  });

  it('should pass through all optional fields', () => {
    const config = {
      universalIdentifier: 'a9faf5f8-cf7e-4f24-9d37-fd523c30febe',
      displayName: 'My App',
      description: 'My app description',
      applicationVariables: {
        API_KEY: {
          universalIdentifier: '3a327392-3a0f-4605-9223-0633f063eaf6',
          description: 'API Key',
          isSecret: true,
        },
      },
      defaultRoleUniversalIdentifier: '68bb56f3-8300-4cb5-8cc3-8da9ee66f1b2',
    };

    const result = defineApplication(config);

    expect(result.success).toBe(true);
    expect(result.config).toEqual({
      ...config,
      logo: undefined,
      galleryImages: [],
    });
    expect(result.config?.applicationVariables).toBeDefined();
    expect(result.config?.defaultRoleUniversalIdentifier).toBe(
      '68bb56f3-8300-4cb5-8cc3-8da9ee66f1b2',
    );
  });

  it('should accept config without defaultRoleUniversalIdentifier (auto-wired by defineApplicationRole)', () => {
    const config = {
      universalIdentifier: 'a9faf5f8-cf7e-4f24-9d37-fd523c30febe',
      displayName: 'My App',
      description: 'My app description',
    };

    const result = defineApplication(config);

    expect(result.success).toBe(true);
    expect(result.errors).toEqual([]);
    expect(result.warnings).toEqual([]);
    expect(result.config?.defaultRoleUniversalIdentifier).toBeUndefined();
  });

  it('should warn that defaultRoleUniversalIdentifier is deprecated when provided', () => {
    const result = defineApplication({
      universalIdentifier: 'a9faf5f8-cf7e-4f24-9d37-fd523c30febe',
      displayName: 'My App',
      description: 'My app description',
      defaultRoleUniversalIdentifier: '68bb56f3-8300-4cb5-8cc3-8da9ee66f1b2',
    });

    const warnings = result.warnings ?? [];

    expect(result.success).toBe(true);
    expect(result.errors).toEqual([]);
    expect(warnings).toHaveLength(1);
    expect(warnings[0]).toMatch(/deprecated/i);
    expect(warnings[0]).toMatch(/defineApplicationRole/);
  });

  it('should warn when category is not a known ApplicationCategory', () => {
    const result = defineApplication({
      universalIdentifier: 'a9faf5f8-cf7e-4f24-9d37-fd523c30febe',
      displayName: 'My App',
      description: 'My app description',
      category: 'NotARealCategory',
    });

    const warnings = result.warnings ?? [];

    expect(result.success).toBe(true);
    expect(
      warnings.some((warning) => warning.includes('NotARealCategory')),
    ).toBe(true);
  });

  it('should not warn when category is a known ApplicationCategory', () => {
    const result = defineApplication({
      universalIdentifier: 'a9faf5f8-cf7e-4f24-9d37-fd523c30febe',
      displayName: 'My App',
      description: 'My app description',
      category: 'Data',
    });

    expect(result.warnings ?? []).toEqual([]);
  });

  it('should warn when a server variable is both required and deprecated', () => {
    const result = defineApplication({
      universalIdentifier: 'a9faf5f8-cf7e-4f24-9d37-fd523c30febe',
      displayName: 'My App',
      description: 'My app description',
      serverVariables: {
        API_KEY: { isRequired: true, isDeprecated: true },
      },
    });

    const warnings = result.warnings ?? [];

    expect(result.success).toBe(true);
    expect(warnings.some((warning) => warning.includes('API_KEY'))).toBe(true);
  });

  it('should warn when an application variable is both required and deprecated', () => {
    const result = defineApplication({
      universalIdentifier: 'a9faf5f8-cf7e-4f24-9d37-fd523c30febe',
      displayName: 'My App',
      description: 'My app description',
      applicationVariables: {
        API_KEY: {
          universalIdentifier: 'c2d4e6f8-1a3b-4c5d-8e7f-9a0b1c2d3e4f',
          isSecret: true,
          isRequired: true,
          isDeprecated: true,
        },
      },
    });

    const warnings = result.warnings ?? [];

    expect(result.success).toBe(true);
    expect(warnings.some((warning) => warning.includes('API_KEY'))).toBe(true);
  });

  it('should not warn when an application variable is only required', () => {
    const result = defineApplication({
      universalIdentifier: 'a9faf5f8-cf7e-4f24-9d37-fd523c30febe',
      displayName: 'My App',
      description: 'My app description',
      applicationVariables: {
        API_KEY: {
          universalIdentifier: 'c2d4e6f8-1a3b-4c5d-8e7f-9a0b1c2d3e4f',
          isSecret: true,
          isRequired: true,
        },
      },
    });

    expect(result.warnings ?? []).toEqual([]);
  });

  it('should accept a user application variable', () => {
    const result = defineApplication({
      universalIdentifier: 'a9faf5f8-cf7e-4f24-9d37-fd523c30febe',
      displayName: 'My App',
      description: 'My app description',
      applicationVariables: {
        RECORD_MY_MEETINGS: {
          universalIdentifier: 'c2d4e6f8-1a3b-4c5d-8e7f-9a0b1c2d3e4f',
          type: FieldMetadataType.BOOLEAN,
          scope: 'USER',
        },
      },
    });

    expect(result.success).toBe(true);
    expect(result.errors).toEqual([]);
  });

  it('should accept a user application variable with a default value', () => {
    const result = defineApplication({
      universalIdentifier: 'a9faf5f8-cf7e-4f24-9d37-fd523c30febe',
      displayName: 'My App',
      description: 'My app description',
      applicationVariables: {
        RECORD_MY_MEETINGS: {
          universalIdentifier: 'c2d4e6f8-1a3b-4c5d-8e7f-9a0b1c2d3e4f',
          type: FieldMetadataType.BOOLEAN,
          value: true,
          scope: 'USER',
        },
      },
    });

    expect(result.success).toBe(true);
    expect(result.errors).toEqual([]);
  });

  it('should accept a secret and required user application variable', () => {
    const result = defineApplication({
      universalIdentifier: 'a9faf5f8-cf7e-4f24-9d37-fd523c30febe',
      displayName: 'My App',
      description: 'My app description',
      applicationVariables: {
        API_KEY: {
          universalIdentifier: 'c2d4e6f8-1a3b-4c5d-8e7f-9a0b1c2d3e4f',
          isSecret: true,
          isRequired: true,
          scope: 'USER',
        },
      },
    });

    expect(result.success).toBe(true);
    expect(result.errors).toEqual([]);
  });

  it('should return error when an application variable scope is unknown', () => {
    const result = defineApplication({
      universalIdentifier: 'a9faf5f8-cf7e-4f24-9d37-fd523c30febe',
      displayName: 'My App',
      description: 'My app description',
      applicationVariables: {
        RECORD_MY_MEETINGS: {
          universalIdentifier: 'c2d4e6f8-1a3b-4c5d-8e7f-9a0b1c2d3e4f',
          scope: 'TEAM' as never,
        },
      },
    });

    expect(result.success).toBe(false);
    expect(result.errors).toEqual([
      'Application variable "RECORD_MY_MEETINGS" must have a known scope (WORKSPACE, USER)',
    ]);
  });

  it('should accept a billable operation mapped to a known operationType', () => {
    const result = defineApplication({
      universalIdentifier: 'a9faf5f8-cf7e-4f24-9d37-fd523c30febe',
      displayName: 'My App',
      description: 'My app description',
      billing: {
        operations: {
          recordMeeting: {
            operationType: 'CALL_RECORDING',
            label: 'Meeting recording',
          },
        },
      },
    });

    expect(result.success).toBe(true);
    expect(result.errors).toEqual([]);
  });

  it('should return error when a billable operation maps to an unknown operationType', () => {
    const result = defineApplication({
      universalIdentifier: 'a9faf5f8-cf7e-4f24-9d37-fd523c30febe',
      displayName: 'My App',
      description: 'My app description',
      billing: {
        operations: {
          recordMeeting: {
            operationType: 'MEETING_RECORDING' as never,
            label: 'Meeting recording',
          },
        },
      },
    });

    expect(result.success).toBe(false);
    expect(
      (result.errors ?? []).some((error) => error.includes('recordMeeting')),
    ).toBe(true);
  });

  it('should return error when a billable operation has an empty label', () => {
    const result = defineApplication({
      universalIdentifier: 'a9faf5f8-cf7e-4f24-9d37-fd523c30febe',
      displayName: 'My App',
      description: 'My app description',
      billing: {
        operations: {
          recordMeeting: { operationType: 'CALL_RECORDING', label: '' },
        },
      },
    });

    expect(result.success).toBe(false);
    expect(result.errors).toContain(
      'Billable operation "recordMeeting" must have a non empty label',
    );
  });

  it('should accept a billable operation with only a label and an icon', () => {
    const result = defineApplication({
      universalIdentifier: 'a9faf5f8-cf7e-4f24-9d37-fd523c30febe',
      displayName: 'My App',
      description: 'My app description',
      billing: {
        operations: {
          enrichPerson: { label: 'Person enrichment', icon: 'IconUserSearch' },
        },
      },
    });

    expect(result.success).toBe(true);
  });

  it('should return error when a billable operation has an empty icon', () => {
    const result = defineApplication({
      universalIdentifier: 'a9faf5f8-cf7e-4f24-9d37-fd523c30febe',
      displayName: 'My App',
      description: 'My app description',
      billing: {
        operations: {
          enrichPerson: { label: 'Person enrichment', icon: '' },
        },
      },
    });

    expect(result.success).toBe(false);
    expect(result.errors).toContain(
      'Billable operation "enrichPerson" must have a non empty icon when set',
    );
  });

  it('should accept a flat and a per member recurring charge', () => {
    const result = defineApplication({
      universalIdentifier: 'a9faf5f8-cf7e-4f24-9d37-fd523c30febe',
      displayName: 'My App',
      description: 'My app description',
      billing: {
        recurring: {
          platformFee: {
            period: 'MONTH',
            amountMicroCredits: 20_000_000,
            label: 'Platform fee',
          },
          seat: {
            period: 'MONTH',
            amountMicroCredits: 5_000_000,
            per: 'WORKSPACE_MEMBER',
            label: 'Per member',
          },
        },
      },
    });

    expect(result.success).toBe(true);
    expect(result.errors).toEqual([]);
    expect(result.warnings).toEqual([
      '`billing.recurring` is no longer charged. Declare `billing.prices` instead.',
    ]);
  });

  it('should return error when a recurring charge has an unknown period', () => {
    const result = defineApplication({
      universalIdentifier: 'a9faf5f8-cf7e-4f24-9d37-fd523c30febe',
      displayName: 'My App',
      description: 'My app description',
      billing: {
        recurring: {
          platformFee: {
            period: 'WEEK' as never,
            amountMicroCredits: 20_000_000,
            label: 'Platform fee',
          },
        },
      },
    });

    expect(result.success).toBe(false);
    expect(
      (result.errors ?? []).some((error) => error.includes('platformFee')),
    ).toBe(true);
  });

  it('should return error when a recurring charge amount is not a positive integer', () => {
    const result = defineApplication({
      universalIdentifier: 'a9faf5f8-cf7e-4f24-9d37-fd523c30febe',
      displayName: 'My App',
      description: 'My app description',
      billing: {
        recurring: {
          platformFee: {
            period: 'MONTH',
            amountMicroCredits: 0,
            label: 'Platform fee',
          },
        },
      },
    });

    expect(result.success).toBe(false);
    expect(result.errors).toContain(
      'Recurring charge "platformFee" must have a positive integer amountMicroCredits',
    );
  });

  it('should return error when a recurring charge amount exceeds the per unit maximum', () => {
    const result = defineApplication({
      universalIdentifier: 'a9faf5f8-cf7e-4f24-9d37-fd523c30febe',
      displayName: 'My App',
      description: 'My app description',
      billing: {
        recurring: {
          platformFee: {
            period: 'MONTH',
            amountMicroCredits: MAX_RECURRING_CHARGE_MICRO_CREDITS_PER_UNIT + 1,
            label: 'Platform fee',
          },
        },
      },
    });

    expect(result.success).toBe(false);
    expect(result.errors?.[0]).toContain(
      'exceeds the maximum amountMicroCredits',
    );
  });

  it('should accept a recurring charge amount exactly at the per unit maximum', () => {
    const result = defineApplication({
      universalIdentifier: 'a9faf5f8-cf7e-4f24-9d37-fd523c30febe',
      displayName: 'My App',
      description: 'My app description',
      billing: {
        recurring: {
          platformFee: {
            period: 'MONTH',
            amountMicroCredits: MAX_RECURRING_CHARGE_MICRO_CREDITS_PER_UNIT,
            label: 'Platform fee',
          },
        },
      },
    });

    expect(result.success).toBe(true);
  });

  it('should accept a flat and a per member price', () => {
    const result = defineApplication({
      universalIdentifier: 'a9faf5f8-cf7e-4f24-9d37-fd523c30febe',
      displayName: 'My App',
      description: 'My app description',
      billing: {
        prices: [
          {
            universalIdentifier: '3f0c9a52-6b1e-4d7a-9c35-8e2f1a4b7d60',
            label: 'Platform',
            type: 'RECURRING',
            billingPeriod: 'MONTHLY',
            amountCents: MAX_APPLICATION_BILLING_PRICE_AMOUNT_CENTS,
          },
          {
            universalIdentifier: 'b7e41d08-2a93-4f5c-8d16-0c9e3b5a7f21',
            label: 'Per member',
            description: 'Monthly price per workspace member',
            type: 'RECURRING',
            billingPeriod: 'MONTHLY',
            amountCents: 1000,
            currency: 'USD',
            per: 'WORKSPACE_MEMBER',
          },
        ],
      },
    });

    expect(result.success).toBe(true);
    expect(result.errors).toEqual([]);
    expect(result.warnings).toEqual([]);
  });

  it('should return error when a price amount is not a positive integer or exceeds the maximum', () => {
    const result = defineApplication({
      universalIdentifier: 'a9faf5f8-cf7e-4f24-9d37-fd523c30febe',
      displayName: 'My App',
      description: 'My app description',
      billing: {
        prices: [
          {
            universalIdentifier: '5d2a8c7e-91b4-4e36-a07f-6c1d9e3b2a84',
            label: 'Free',
            type: 'RECURRING',
            billingPeriod: 'MONTHLY',
            amountCents: 0,
          },
          {
            universalIdentifier: 'e94b6f13-7c20-4a8d-b5e9-2f7a0d1c6b35',
            label: 'Fractional',
            type: 'RECURRING',
            billingPeriod: 'MONTHLY',
            amountCents: 9.99,
          },
          {
            universalIdentifier: '0a6d3e9b-4f85-4c12-9e7a-b3c8d5f2e170',
            label: 'Excessive',
            type: 'RECURRING',
            billingPeriod: 'MONTHLY',
            amountCents: MAX_APPLICATION_BILLING_PRICE_AMOUNT_CENTS + 1,
          },
        ],
      },
    });

    expect(result.success).toBe(false);
    expect(result.errors).toEqual([
      `billing.prices[0] must have a positive integer amountCents of at most ${MAX_APPLICATION_BILLING_PRICE_AMOUNT_CENTS}`,
      `billing.prices[1] must have a positive integer amountCents of at most ${MAX_APPLICATION_BILLING_PRICE_AMOUNT_CENTS}`,
      `billing.prices[2] must have a positive integer amountCents of at most ${MAX_APPLICATION_BILLING_PRICE_AMOUNT_CENTS}`,
    ]);
  });

  it('should return error when a price has an empty label or description', () => {
    const result = defineApplication({
      universalIdentifier: 'a9faf5f8-cf7e-4f24-9d37-fd523c30febe',
      displayName: 'My App',
      description: 'My app description',
      billing: {
        prices: [
          {
            universalIdentifier: 'c18f7b24-d6a9-4035-8b4e-7a2e9c0d5f63',
            label: '',
            description: '',
            type: 'RECURRING',
            billingPeriod: 'MONTHLY',
            amountCents: 1000,
          },
        ],
      },
    });

    expect(result.success).toBe(false);
    expect(result.errors).toEqual([
      'billing.prices[0] must have a non empty label',
      'billing.prices[0] must have a non empty description when set',
    ]);
  });

  it('should return error when a price has no universalIdentifier', () => {
    const result = defineApplication({
      universalIdentifier: 'a9faf5f8-cf7e-4f24-9d37-fd523c30febe',
      displayName: 'My App',
      description: 'My app description',
      billing: {
        prices: [
          {
            universalIdentifier: '',
            label: 'Platform',
            type: 'RECURRING',
            billingPeriod: 'MONTHLY',
            amountCents: 2000,
          },
        ],
      },
    });

    expect(result.success).toBe(false);
    expect(result.errors).toEqual([
      'billing.prices[0] must have a universalIdentifier',
    ]);
  });

  it('should return error when a name is both a recurring charge and a billable operation', () => {
    const result = defineApplication({
      universalIdentifier: 'a9faf5f8-cf7e-4f24-9d37-fd523c30febe',
      displayName: 'My App',
      description: 'My app description',
      billing: {
        recurring: {
          recordMeeting: {
            period: 'MONTH',
            amountMicroCredits: 20_000_000,
            label: 'Platform fee',
          },
        },
        operations: {
          recordMeeting: {
            operationType: 'CALL_RECORDING',
            label: 'Meeting recording',
          },
        },
      },
    });

    expect(result.success).toBe(false);
    expect(result.errors).toContain(
      '"recordMeeting" is declared both as a recurring charge and as a billable operation. Give them distinct names.',
    );
  });

  describe('billing.freeUsage', () => {
    const freeCallRecording: ApplicationFreeUsage = {
      key: 'calls',
      label: 'Free call recording',
      creditsMicro: 10_000_000,
      per: 'user',
      period: 'billingPeriod',
      operationTypes: ['CALL_RECORDING'],
      planKeys: ['ORGANIZATION_V2'],
    };

    const defineTwentyApplicationWithFreeUsage = (
      freeUsage: ApplicationFreeUsage[],
    ) =>
      defineApplication({
        universalIdentifier:
          TWENTY_PUBLIC_APP_UNIVERSAL_IDENTIFIERS.CALL_RECORDER,
        displayName: 'Call Recorder',
        description: 'Records calls',
        billing: { freeUsage },
      });

    it('should accept per user and per workspace entries on distinct operation types', () => {
      const result = defineTwentyApplicationWithFreeUsage([
        freeCallRecording,
        {
          key: 'operations',
          label: 'Free operations',
          creditsMicro: 1_000_000,
          per: 'workspace',
          period: 'month',
          operationTypes: ['APP_OPERATION'],
        },
      ]);

      expect(result.success).toBe(true);
      expect(result.errors).toEqual([]);
      expect(result.warnings).toEqual([]);
    });

    it('should accept a single entry covering all of the app usage', () => {
      const { operationTypes: _operationTypes, ...allUsage } =
        freeCallRecording;

      const result = defineTwentyApplicationWithFreeUsage([allUsage]);

      expect(result.success).toBe(true);
    });

    it('should return an error for each invalid field', () => {
      const result = defineTwentyApplicationWithFreeUsage([
        {
          key: '',
          label: '',
          creditsMicro: 0,
          per: 'member' as never,
          period: 'year' as never,
          operationTypes: [],
          planKeys: [],
        },
        {
          ...freeCallRecording,
          creditsMicro: 1.5,
          operationTypes: ['SUBSCRIPTION' as never],
          planKeys: [''],
        },
      ]);

      expect(result.success).toBe(false);
      expect(result.errors).toEqual([
        'billing.freeUsage[0] must have a non empty key',
        'billing.freeUsage[0] must have a non empty label',
        'billing.freeUsage[0] must have a positive integer creditsMicro',
        'billing.freeUsage[0] must be per a known scope (user, workspace)',
        'billing.freeUsage[0] must have a known period (day, week, month, billingPeriod)',
        "billing.freeUsage[0] must list at least one operationType, or omit operationTypes to cover all of the app's usage",
        'billing.freeUsage[0] must list non empty planKeys, or omit planKeys to apply on every plan',
        'billing.freeUsage[1] must have a positive integer creditsMicro',
        'billing.freeUsage[1] must only list known operationTypes (AI_CHAT_TOKEN, AI_WORKFLOW_TOKEN, WORKFLOW_EXECUTION, CODE_EXECUTION, WEB_SEARCH, CALL_RECORDING, EMAIL_SEND, APP_OPERATION)',
        'billing.freeUsage[1] must list non empty planKeys, or omit planKeys to apply on every plan',
      ]);
    });

    it('should return an error when keys repeat or an operation type is in two entries', () => {
      const result = defineTwentyApplicationWithFreeUsage([
        freeCallRecording,
        {
          ...freeCallRecording,
          operationTypes: ['APP_OPERATION', 'CALL_RECORDING'],
        },
      ]);

      expect(result.success).toBe(false);
      expect(result.errors).toEqual([
        'billing.freeUsage[1] reuses the key "calls". Free usage keys must be unique.',
        'billing.freeUsage[1] covers CALL_RECORDING, which billing.freeUsage[0] already covers. An operationType can be in at most one free usage entry.',
      ]);
    });

    it('should return an error when an entry covering all usage is not the only one', () => {
      const { operationTypes: _operationTypes, ...allUsage } =
        freeCallRecording;

      const result = defineTwentyApplicationWithFreeUsage([
        { ...allUsage, key: 'all' },
        freeCallRecording,
      ]);

      expect(result.success).toBe(false);
      expect(result.errors).toEqual([
        "A billing.freeUsage entry without operationTypes covers all of the app's usage, so it must be the only entry",
      ]);
    });

    it("should warn that free usage is ignored outside Twenty's own applications", () => {
      const result = defineApplication({
        universalIdentifier: 'a9faf5f8-cf7e-4f24-9d37-fd523c30febe',
        displayName: 'My App',
        description: 'My app description',
        billing: { freeUsage: [freeCallRecording] },
      });

      expect(result.success).toBe(true);
      expect(result.warnings).toEqual([
        "`billing.freeUsage` is only honored for Twenty's own applications, so it is ignored for this one.",
      ]);
    });
  });

  it('should accept allowed outbound hosts', () => {
    const result = defineApplication({
      universalIdentifier: 'a9faf5f8-cf7e-4f24-9d37-fd523c30febe',
      displayName: 'My App',
      description: 'My app description',
      allowedOutboundHosts: ['us-west-2.recall.ai', '*.recall.ai'],
    });

    expect(result.success).toBe(true);
    expect(result.config?.allowedOutboundHosts).toEqual([
      'us-west-2.recall.ai',
      '*.recall.ai',
    ]);
  });

  it.each(['https://api.recall.ai', 'localhost', '10.0.0.1', '*'])(
    'should return error when an allowed outbound host is %p',
    (allowedOutboundHost) => {
      const result = defineApplication({
        universalIdentifier: 'a9faf5f8-cf7e-4f24-9d37-fd523c30febe',
        displayName: 'My App',
        description: 'My app description',
        allowedOutboundHosts: [allowedOutboundHost],
      });

      expect(result.success).toBe(false);
      expect(result.errors).toContain(
        `Allowed outbound host "${allowedOutboundHost}" must be a lowercase hostname, such as api.example.com, or *. followed by one`,
      );
    },
  );

  it('should accept requested iframe media permissions for exact HTTPS origins', () => {
    const config = {
      universalIdentifier: 'a9faf5f8-cf7e-4f24-9d37-fd523c30febe',
      displayName: 'My App',
      description: 'My app description',
      requestedIframeMediaPermissions: [
        {
          origin: 'https://phone.example.com',
          microphone: true,
          camera: false,
        },
        { origin: 'https://video.example.com', microphone: true, camera: true },
      ],
    };

    const result = defineApplication(config);

    expect(result.success).toBe(true);
    expect(result.config?.requestedIframeMediaPermissions).toEqual(
      config.requestedIframeMediaPermissions,
    );
  });

  it.each([
    'http://phone.example.com',
    'https://phone.example.com/',
    'https://phone.example.com/calls',
    'https://*.example.com',
  ])(
    'should return error when a requested iframe media origin is %p',
    (origin) => {
      const result = defineApplication({
        universalIdentifier: 'a9faf5f8-cf7e-4f24-9d37-fd523c30febe',
        displayName: 'My App',
        description: 'My app description',
        requestedIframeMediaPermissions: [
          { origin, microphone: true, camera: false },
        ],
      });

      expect(result.success).toBe(false);
      expect(result.errors).toContain(
        `Requested iframe media origin "${origin}" must be an exact HTTPS origin, such as https://example.com`,
      );
    },
  );

  it('should return error when a requested iframe media permission allows no media', () => {
    const result = defineApplication({
      universalIdentifier: 'a9faf5f8-cf7e-4f24-9d37-fd523c30febe',
      displayName: 'My App',
      description: 'My app description',
      requestedIframeMediaPermissions: [
        {
          origin: 'https://phone.example.com',
          microphone: false,
          camera: false,
        },
      ],
    });

    expect(result.success).toBe(false);
    expect(result.errors).toContain(
      'Requested iframe media origin "https://phone.example.com" must allow the microphone, the camera, or both',
    );
  });

  it('should return error when a requested iframe media origin is declared twice', () => {
    const result = defineApplication({
      universalIdentifier: 'a9faf5f8-cf7e-4f24-9d37-fd523c30febe',
      displayName: 'My App',
      description: 'My app description',
      requestedIframeMediaPermissions: [
        {
          origin: 'https://phone.example.com',
          microphone: true,
          camera: false,
        },
        {
          origin: 'https://phone.example.com',
          microphone: false,
          camera: true,
        },
      ],
    });

    expect(result.success).toBe(false);
    expect(result.errors).toContain(
      'Requested iframe media origin "https://phone.example.com" is declared more than once',
    );
  });

  it('should return error when an application requests too many iframe media origins', () => {
    const result = defineApplication({
      universalIdentifier: 'a9faf5f8-cf7e-4f24-9d37-fd523c30febe',
      displayName: 'My App',
      description: 'My app description',
      requestedIframeMediaPermissions: Array.from(
        { length: MAX_ALLOWED_IFRAME_ORIGINS + 1 },
        (_, index) => ({
          origin: `https://phone-${index}.example.com`,
          microphone: true,
          camera: false,
        }),
      ),
    });

    expect(result.success).toBe(false);
    expect(result.errors).toContain(
      `An application can request iframe media access for up to ${MAX_ALLOWED_IFRAME_ORIGINS} origins`,
    );
  });

  it('should return error when universalIdentifier is missing', () => {
    const config = {
      displayName: 'My App',
    };

    const result = defineApplication(config as any);

    expect(result.success).toBe(false);
    expect(result.errors).toContain(
      'Application must have a universalIdentifier',
    );
  });

  it('should return error when universalIdentifier is empty string', () => {
    const config = {
      universalIdentifier: '',
      displayName: 'My App',
    };

    const result = defineApplication(config as any);

    expect(result.success).toBe(false);
    expect(result.errors).toContain(
      'Application must have a universalIdentifier',
    );
  });
});
