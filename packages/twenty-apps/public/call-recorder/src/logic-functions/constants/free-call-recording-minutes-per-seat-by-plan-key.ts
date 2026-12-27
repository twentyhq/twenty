export const FREE_CALL_RECORDING_MINUTES_PER_SEAT_BY_PLAN_KEY: Partial<
  Record<string, number>
> = {
  ORGANIZATION_V3: 10 * 60,
  ORGANIZATION_V2: 20 * 60,
  ENTERPRISE_V2: 20 * 60,
};
