export type FieldRule =
  | {
      type: 'string';
      required?: boolean;
      trim?: boolean;
      minLength?: number;
      maxLength?: number;
      pattern?: RegExp;
      patternMessage?: string;
      enum?: readonly string[];
    }
  | {
      type: 'number';
      required?: boolean;
      integer?: boolean;
      min?: number;
      max?: number;
    }
  | {
      type: 'boolean';
      required?: boolean;
    }
  | {
      type: 'array';
      required?: boolean;
      maxItems?: number;
      itemType: 'string' | 'number' | 'attachment';
    };

export const PATTERNS = {
  email: /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/,
  username: /^[a-z0-9_.-]{3,30}$/,
  ymdDate: /^\d{4}-\d{2}-\d{2}$/,
  hhmmTime: /^([01]\d|2[0-3]):[0-5]\d$/,
  hexColor: /^#[0-9A-Fa-f]{6}$/,
  otp: /^\d{6}$/,
  httpUrl: /^https?:\/\/.+$/i,
} as const;

export function validateSchema<T extends Record<string, unknown>>(
  raw: unknown,
  schema: Record<string, FieldRule>,
  options: { allowUnknown?: boolean } = {}
): { ok: true; data: T } | { ok: false; error: string } {
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) {
    return { ok: false, error: 'Request body must be a JSON object.' };
  }

  const input = raw as Record<string, unknown>;
  if (!options.allowUnknown) {
    for (const key of Object.keys(input)) {
      if (!(key in schema)) {
        return { ok: false, error: `Unexpected field "${key}".` };
      }
    }
  }

  const output: Record<string, unknown> = {};

  for (const [key, rule] of Object.entries(schema)) {
    const val = input[key];

    if (val === undefined || val === null) {
      if (rule.required) {
        return { ok: false, error: `Field "${key}" is required.` };
      }
      continue;
    }

    if (rule.type === 'string') {
      if (typeof val !== 'string') {
        return { ok: false, error: `Field "${key}" must be a string.` };
      }
      const str = rule.trim === false ? val : val.trim();
      if (rule.required && str.length === 0) {
        return { ok: false, error: `Field "${key}" cannot be empty.` };
      }
      if (rule.minLength !== undefined && str.length < rule.minLength) {
        return {
          ok: false,
          error: `Field "${key}" must be at least ${rule.minLength} characters.`,
        };
      }
      if (rule.maxLength !== undefined && str.length > rule.maxLength) {
        return {
          ok: false,
          error: `Field "${key}" must be at most ${rule.maxLength} characters.`,
        };
      }
      if (rule.enum && !rule.enum.includes(str)) {
        return {
          ok: false,
          error: `Field "${key}" must be one of: ${rule.enum.join(', ')}.`,
        };
      }
      if (rule.pattern && str.length > 0 && !rule.pattern.test(str)) {
        return {
          ok: false,
          error: rule.patternMessage ?? `Field "${key}" has an invalid format.`,
        };
      }
      output[key] = str;
    } else if (rule.type === 'number') {
      if (typeof val !== 'number' || !Number.isFinite(val)) {
        return { ok: false, error: `Field "${key}" must be a valid number.` };
      }
      if (rule.integer && !Number.isInteger(val)) {
        return { ok: false, error: `Field "${key}" must be an integer.` };
      }
      if (rule.min !== undefined && val < rule.min) {
        return {
          ok: false,
          error: `Field "${key}" must be at least ${rule.min}.`,
        };
      }
      if (rule.max !== undefined && val > rule.max) {
        return {
          ok: false,
          error: `Field "${key}" must be at most ${rule.max}.`,
        };
      }
      output[key] = val;
    } else if (rule.type === 'boolean') {
      if (typeof val !== 'boolean') {
        return { ok: false, error: `Field "${key}" must be a boolean.` };
      }
      output[key] = val;
    } else if (rule.type === 'array') {
      if (!Array.isArray(val)) {
        return { ok: false, error: `Field "${key}" must be an array.` };
      }
      if (rule.maxItems !== undefined && val.length > rule.maxItems) {
        return {
          ok: false,
          error: `Field "${key}" cannot exceed ${rule.maxItems} items.`,
        };
      }
      if (rule.itemType === 'string') {
        const cleaned: string[] = [];
        for (const item of val) {
          if (typeof item !== 'string' || item.trim().length > 200) {
            return {
              ok: false,
              error: `Field "${key}" must contain valid strings (max 200 chars).`,
            };
          }
          cleaned.push(item.trim());
        }
        output[key] = cleaned;
      } else if (rule.itemType === 'number') {
        const cleaned: number[] = [];
        for (const item of val) {
          if (typeof item !== 'number' || !Number.isFinite(item) || item < 0) {
            return {
              ok: false,
              error: `Field "${key}" must contain non-negative numbers.`,
            };
          }
          cleaned.push(item);
        }
        output[key] = cleaned;
      } else if (rule.itemType === 'attachment') {
        const cleaned: Array<{ label: string; url: string }> = [];
        for (const item of val) {
          if (typeof item !== 'object' || item === null || Array.isArray(item)) {
            return {
              ok: false,
              error: `Each item in "${key}" must be an object.`,
            };
          }
          const rec = item as Record<string, unknown>;
          if (
            typeof rec.label !== 'string' ||
            typeof rec.url !== 'string' ||
            rec.label.trim().length === 0 ||
            rec.label.trim().length > 100 ||
            !PATTERNS.httpUrl.test(rec.url.trim())
          ) {
            return {
              ok: false,
              error: `Each attachment in "${key}" must have a label and a valid http(s) URL.`,
            };
          }
          cleaned.push({ label: rec.label.trim(), url: rec.url.trim() });
        }
        output[key] = cleaned;
      }
    }
  }

  return { ok: true, data: output as T };
}

export async function parseValidatedJson<T extends Record<string, unknown>>(
  req: Request,
  schema: Record<string, FieldRule>,
  options: { allowUnknown?: boolean } = {}
): Promise<{ ok: true; data: T } | { ok: false; error: string }> {
  let raw: unknown;
  try {
    raw = await req.json();
  } catch {
    return { ok: false, error: 'Malformed JSON request body.' };
  }
  return validateSchema<T>(raw, schema, options);
}
