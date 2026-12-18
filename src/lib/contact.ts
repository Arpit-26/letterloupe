export const DEFAULT_FORM_ENDPOINT = 'https://formsubmit.co/bhardwajarpit79@gmail.com';

const metaEnv =
  typeof import.meta !== 'undefined'
    ? (import.meta as ImportMeta & { env?: Record<string, string | undefined> }).env
    : undefined;

export function getFormEndpoint(): string {
  const configured = (
    metaEnv?.PUBLIC_FORM_ENDPOINT ??
    (typeof process !== 'undefined' ? process.env?.PUBLIC_FORM_ENDPOINT : undefined) ??
    ''
  ).trim();
  return configured || DEFAULT_FORM_ENDPOINT;
}

export function resolveAjaxFormEndpoint(endpoint: string): string {
  const trimmed = endpoint.trim();
  if (trimmed.startsWith('https://formsubmit.co/') && !trimmed.startsWith('https://formsubmit.co/ajax/')) {
    return trimmed.replace('https://formsubmit.co/', 'https://formsubmit.co/ajax/');
  }
  return trimmed;
}

export const CONTACT_TOPICS = [
  'Report a problem',
  'A word is wrong or missing',
  'Review or feedback',
  'Suggest a feature',
  'Something else',
] as const;

export type ContactTopic = (typeof CONTACT_TOPICS)[number];

const TOPIC_ALIAS_MAP: Record<string, ContactTopic> = {
  problem: 'Report a problem',
  'report a problem': 'Report a problem',
  word: 'A word is wrong or missing',
  'a word is wrong or missing': 'A word is wrong or missing',
  review: 'Review or feedback',
  feedback: 'Review or feedback',
  'review or feedback': 'Review or feedback',
  feature: 'Suggest a feature',
  'suggest a feature': 'Suggest a feature',
  other: 'Something else',
  'something else': 'Something else',
};

export function resolveTopicParam(raw: string | null | undefined): ContactTopic | '' {
  if (!raw) return '';
  const key = raw.trim().toLowerCase();
  return TOPIC_ALIAS_MAP[key] ?? '';
}

export function buildContactSubject(topic: string): string {
  return `LetterLoupe: ${topic.trim() || 'General'}`;
}

export interface ContactFieldErrors {
  email?: string;
  topic?: string;
  message?: string;
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export const CONTACT_MESSAGE_MIN = 10;
export const CONTACT_MESSAGE_MAX = 2000;

export function validateEmailField(value: string): string | undefined {
  const trimmed = value.trim();
  if (!trimmed) return 'Enter your email address.';
  if (!EMAIL_PATTERN.test(trimmed)) return 'Enter a valid email address.';
  return undefined;
}

export function validateTopicField(value: string): string | undefined {
  if (!CONTACT_TOPICS.includes(value as ContactTopic)) {
    return 'Select what this is about.';
  }
  return undefined;
}

export function validateMessageField(value: string): string | undefined {
  const trimmed = value.trim();
  if (!trimmed) return 'Enter a message.';
  if (trimmed.length < CONTACT_MESSAGE_MIN) {
    return `Message must be at least ${CONTACT_MESSAGE_MIN} characters.`;
  }
  if (value.length > CONTACT_MESSAGE_MAX) {
    return `Message must be ${CONTACT_MESSAGE_MAX.toLocaleString('en-US')} characters or fewer.`;
  }
  return undefined;
}

export function validateContactFields(values: {
  email: string;
  topic: string;
  message: string;
}): ContactFieldErrors {
  const errors: ContactFieldErrors = {};
  const emailError = validateEmailField(values.email);
  if (emailError) errors.email = emailError;
  const topicError = validateTopicField(values.topic);
  if (topicError) errors.topic = topicError;
  const messageError = validateMessageField(values.message);
  if (messageError) errors.message = messageError;
  return errors;
}
