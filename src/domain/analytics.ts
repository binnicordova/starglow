import { EVENTS, EventName, EventParams, REMOTE_DEFAULTS, RemoteValues } from '../config/analytics';

const MAX_STRING = 40;

/** Keeps only the params the event plan allows, with short primitive values. */
export function cleanParams(name: EventName, params: EventParams = {}): EventParams {
  const allowed: readonly string[] = EVENTS[name];
  const out: EventParams = {};
  for (const key of allowed) {
    const value = params[key];
    if (typeof value === 'string') out[key] = value.slice(0, MAX_STRING);
    else if (typeof value === 'number' && Number.isFinite(value)) out[key] = value;
    else if (typeof value === 'boolean') out[key] = value;
  }
  return out;
}

export const splitList = (value: string): string[] =>
  value
    .split(',')
    .map((v) => v.trim())
    .filter(Boolean);

/** Whether `track(name)` should send, given the remote kill switch and drop list. */
export function eventEnabled(name: EventName, remote: RemoteValues): boolean {
  return remote.analytics_enabled && !splitList(remote.analytics_disabled_events).includes(name);
}

/** Theme ids to offer: the remote list filtered to known ids, always starting with Night. */
export function enabledThemeIds(remote: RemoteValues, known: readonly string[]): string[] {
  const wanted = splitList(remote.sky_themes).filter((id) => known.includes(id));
  return known.filter((id, i) => i === 0 || wanted.includes(id));
}

/** Offer milestones from Remote Config; falls back to the defaults if the value is unusable. */
export function offerMilestones(remote: RemoteValues): number[] {
  const parse = (v: string) =>
    splitList(v)
      .map(Number)
      .filter((n) => Number.isInteger(n) && n >= 1 && n <= 75);
  const list = parse(remote.pass_offer_milestones);
  return list.length ? list : parse(REMOTE_DEFAULTS.pass_offer_milestones);
}

/** Reads raw Remote Config values into typed values, keeping defaults for anything missing. */
export function readRemote(
  get: (key: string) => { asString(): string; asBoolean(): boolean } | undefined,
): RemoteValues {
  const out = { ...REMOTE_DEFAULTS } as RemoteValues;
  for (const key of Object.keys(REMOTE_DEFAULTS) as (keyof RemoteValues)[]) {
    const v = get(key);
    if (!v) continue;
    if (typeof REMOTE_DEFAULTS[key] === 'boolean') (out as Record<string, unknown>)[key] = v.asBoolean();
    else (out as Record<string, unknown>)[key] = v.asString();
  }
  return out;
}
