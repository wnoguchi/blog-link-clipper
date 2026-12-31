import { isFormat, type Format, type Options } from './format';

// The key and the { format, options } shape are unchanged from the jQuery
// version so that existing users keep their settings.
const KEY = 'jsonStore';

export interface Settings {
  format: Format;
  options: Options;
}

export const DEFAULT_SETTINGS: Settings = {
  format: 'simple',
  options: {
    targetBlankCheckBox: true,
    clipWithListTagCheckBox: false,
    noNewlineCheckBox: false,
    shorten: false,
  },
};

function asRecord(value: unknown): Record<string, unknown> {
  return typeof value === 'object' && value !== null ? (value as Record<string, unknown>) : {};
}

export function loadSettings(): Settings {
  let stored: Record<string, unknown> = {};
  try {
    stored = asRecord(JSON.parse(localStorage.getItem(KEY) ?? '{}'));
  } catch (error) {
    console.warn('Ignoring broken settings.', error);
  }

  if (!isFormat(stored.format)) return structuredClone(DEFAULT_SETTINGS);

  const saved = asRecord(stored.options);
  const options = { ...DEFAULT_SETTINGS.options };
  for (const name of Object.keys(options) as (keyof Options)[]) {
    const value = saved[name];
    if (typeof value === 'boolean') options[name] = value;
  }
  return { format: stored.format, options };
}

export function saveSettings(settings: Settings): void {
  localStorage.setItem(KEY, JSON.stringify(settings));
}
