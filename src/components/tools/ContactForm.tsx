import { type SyntheticEvent, useEffect, useRef, useState } from 'react';
import {
  buildContactSubject,
  CONTACT_MESSAGE_MAX,
  CONTACT_TOPICS,
  resolveAjaxFormEndpoint,
  resolveTopicParam,
  validateContactFields,
  validateEmailField,
  validateMessageField,
  validateTopicField,
  type ContactFieldErrors,
} from '../../lib/contact';

interface ContactFormProps {
  endpoint: string;
  accessKey?: string;
}

interface ClientEnvironment {
  browser: string;
  screenSize: string;
}

const inputBaseClass =
  'w-full min-h-12 px-gutter-md py-gutter-sm rounded-tile bg-surface border border-outline font-body text-body-md text-on-surface placeholder:text-on-surface-variant focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:opacity-60 disabled:cursor-not-allowed';

export default function ContactForm({ endpoint, accessKey = '' }: ContactFormProps) {
  const isConnected = endpoint.trim().length > 0;

  const [email, setEmail] = useState('');
  const [name, setName] = useState('');
  const [topic, setTopic] = useState('');
  const [page, setPage] = useState('');
  const [rating, setRating] = useState('');
  const [message, setMessage] = useState('');
  const [errors, setErrors] = useState<ContactFieldErrors>({});
  const [submitting, setSubmitting] = useState(false);
  const [statusKind, setStatusKind] = useState<'idle' | 'success' | 'error'>('idle');
  const [statusMessage, setStatusMessage] = useState('');
  const [clientEnv, setClientEnv] = useState<ClientEnvironment>({
    browser: 'Not detected (JavaScript disabled)',
    screenSize: 'Not detected (JavaScript disabled)',
  });

  const formRef = useRef<HTMLFormElement>(null);
  const emailRef = useRef<HTMLInputElement>(null);
  const topicRef = useRef<HTMLSelectElement>(null);
  const messageRef = useRef<HTMLTextAreaElement>(null);
  const botcheckRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (formRef.current) {
      // Progressive enhancement: native browser validation handles non-JS form posts,
      // while enhanced JS handles inline validation and focus management.
      formRef.current.noValidate = true;
    }

    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    const initialTopic = resolveTopicParam(params.get('topic'));
    const initialPage = params.get('page')?.trim() ?? '';

    if (initialTopic) setTopic(initialTopic);
    if (initialPage) setPage(initialPage);

    setClientEnv({
      browser: window.navigator.userAgent || 'Unknown browser',
      screenSize: `${window.innerWidth}x${window.innerHeight} (screen ${window.screen?.width ?? 0}x${window.screen?.height ?? 0})`,
    });
  }, []);

  const showRating = topic === 'Review or feedback';
  const subjectValue = buildContactSubject(topic);
  const isDisabled = !isConnected || submitting;

  const handleTopicChange = (nextTopic: string) => {
    setTopic(nextTopic);
    if (nextTopic !== 'Review or feedback') {
      setRating('');
    }
    if (errors.topic) {
      setErrors((prev) => ({ ...prev, topic: validateTopicField(nextTopic) }));
    }
  };

  const handleBlurEmail = () => {
    const err = validateEmailField(email);
    setErrors((prev) => ({ ...prev, email: err }));
  };

  const handleBlurTopic = () => {
    const err = validateTopicField(topic);
    setErrors((prev) => ({ ...prev, topic: err }));
  };

  const handleBlurMessage = () => {
    const err = validateMessageField(message);
    setErrors((prev) => ({ ...prev, message: err }));
  };

  const handleSubmit = async (e: SyntheticEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!isConnected || submitting) return;

    if (botcheckRef.current?.checked) {
      // Honeypot ticked: drop submission without contacting the form backend.
      return;
    }

    const nextErrors = validateContactFields({ email, topic, message });
    setErrors(nextErrors);

    if (nextErrors.email || nextErrors.topic || nextErrors.message) {
      setStatusKind('idle');
      setStatusMessage('');
      if (nextErrors.email) {
        emailRef.current?.focus();
      } else if (nextErrors.topic) {
        topicRef.current?.focus();
      } else if (nextErrors.message) {
        messageRef.current?.focus();
      }
      return;
    }

    setSubmitting(true);
    setStatusKind('idle');
    setStatusMessage('');

    try {
      const formEl = formRef.current;
      const formData = formEl ? new FormData(formEl) : new FormData();
      formData.set('email', email.trim());
      formData.set('name', name.trim());
      formData.set('topic', topic);
      formData.set('page', page.trim());
      if (showRating && rating) {
        formData.set('rating', rating);
      } else {
        formData.delete('rating');
      }
      formData.set('message', message);
      formData.set('subject', subjectValue);
      formData.set('_subject', subjectValue);
      formData.set('_template', 'table');
      formData.set('_replyto', email.trim());
      formData.set('from_name', 'LetterLoupe contact form');
      formData.set('browser', clientEnv.browser);
      formData.set('screen_size', clientEnv.screenSize);
      if (accessKey) {
        formData.set('access_key', accessKey);
      }

      const resp = await fetch(resolveAjaxFormEndpoint(endpoint), {
        method: 'POST',
        body: formData,
        headers: {
          Accept: 'application/json',
        },
      });

      let jsonSuccess = true;
      const ct = resp.headers.get('content-type') || '';
      if (ct.includes('application/json')) {
        const body = (await resp.json().catch(() => null)) as { success?: boolean | string } | null;
        if (body && (body.success === false || body.success === 'false')) {
          jsonSuccess = false;
        }
      }

      if (!resp.ok || !jsonSuccess) {
        throw new Error(`Form submit failed (${resp.status})`);
      }

      setEmail('');
      setName('');
      setTopic('');
      setPage('');
      setRating('');
      setMessage('');
      setErrors({});
      if (botcheckRef.current) botcheckRef.current.checked = false;

      setStatusKind('success');
      setStatusMessage("Thanks, your message was sent. We'll reply to your email.");
    } catch {
      setStatusKind('error');
      setStatusMessage("Your message didn't send. Check your connection and try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="rounded-card bg-surface-container-low border border-outline p-gutter-lg md:p-gutter-xl flex flex-col gap-gutter-lg">
      {!isConnected ? (
        <div
          role="note"
          className="rounded-tile bg-surface border border-outline px-gutter-md py-gutter-sm text-body-md text-on-surface font-medium"
        >
          The contact form isn&apos;t connected yet
        </div>
      ) : null}

      <form
        ref={formRef}
        action={isConnected ? endpoint : undefined}
        method="POST"
        onSubmit={handleSubmit}
        className="relative flex flex-col gap-gutter-lg"
      >
        {/* 1. Your email */}
        <div className="flex flex-col gap-gutter-xs">
          <label htmlFor="cf-email" className="font-label text-label-md text-on-surface">
            Your email <span className="text-on-surface-variant font-normal">(required)</span>
          </label>
          <input
            ref={emailRef}
            id="cf-email"
            name="email"
            type="email"
            autoComplete="email"
            required
            disabled={isDisabled}
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              if (errors.email) {
                setErrors((prev) => ({ ...prev, email: validateEmailField(e.target.value) }));
              }
            }}
            onBlur={handleBlurEmail}
            aria-invalid={errors.email ? 'true' : undefined}
            aria-describedby={errors.email ? 'cf-email-hint cf-email-error' : 'cf-email-hint'}
            placeholder="you@example.com"
            className={`${inputBaseClass} ${errors.email ? 'border-tangerine' : ''}`}
          />
          <p id="cf-email-hint" className="font-body text-body-sm text-on-surface-variant">
            Only used to reply to you.
          </p>
          {errors.email ? (
            <p id="cf-email-error" role="alert" className="font-body text-body-sm text-on-surface font-medium">
              {errors.email}
            </p>
          ) : null}
        </div>

        {/* 2. Your name */}
        <div className="flex flex-col gap-gutter-xs">
          <label htmlFor="cf-name" className="font-label text-label-md text-on-surface">
            Your name <span className="text-on-surface-variant font-normal">(optional)</span>
          </label>
          <input
            id="cf-name"
            name="name"
            type="text"
            autoComplete="name"
            disabled={isDisabled}
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="How should we address you?"
            className={inputBaseClass}
          />
        </div>

        {/* 3. What is this about? */}
        <div className="flex flex-col gap-gutter-xs">
          <label htmlFor="cf-topic" className="font-label text-label-md text-on-surface">
            What is this about? <span className="text-on-surface-variant font-normal">(required)</span>
          </label>
          <select
            ref={topicRef}
            id="cf-topic"
            name="topic"
            required
            disabled={isDisabled}
            value={topic}
            onChange={(e) => handleTopicChange(e.target.value)}
            onBlur={handleBlurTopic}
            aria-invalid={errors.topic ? 'true' : undefined}
            aria-describedby={errors.topic ? 'cf-topic-error' : undefined}
            className={`${inputBaseClass} ${errors.topic ? 'border-tangerine' : ''}`}
          >
            <option value="">Select a topic</option>
            {CONTACT_TOPICS.map((opt) => (
              <option key={opt} value={opt}>
                {opt}
              </option>
            ))}
          </select>
          {errors.topic ? (
            <p id="cf-topic-error" role="alert" className="font-body text-body-sm text-on-surface font-medium">
              {errors.topic}
            </p>
          ) : null}
        </div>

        {/* 4. Page or tool */}
        <div className="flex flex-col gap-gutter-xs">
          <label htmlFor="cf-page" className="font-label text-label-md text-on-surface">
            Page or tool <span className="text-on-surface-variant font-normal">(optional)</span>
          </label>
          <input
            id="cf-page"
            name="page"
            type="text"
            disabled={isDisabled}
            value={page}
            onChange={(e) => setPage(e.target.value)}
            placeholder="/five-letter/ or /words/5-letter/starting-with-a/"
            className={inputBaseClass}
          />
        </div>

        {/* 5. Rating (shown only for Review or feedback) */}
        {showRating ? (
          <fieldset className="flex flex-col gap-gutter-xs border-0 p-0 m-0">
            <legend className="font-label text-label-md text-on-surface mb-gutter-xs">
              Your rating of LetterLoupe <span className="text-on-surface-variant font-normal">(optional)</span>
            </legend>
            <div className="flex flex-wrap gap-gutter-sm">
              {[1, 2, 3, 4, 5].map((star) => (
                <label
                  key={star}
                  className="relative inline-flex items-center justify-center min-h-12 min-w-[72px] cursor-pointer"
                >
                  <input
                    type="radio"
                    name="rating"
                    value={String(star)}
                    disabled={isDisabled}
                    checked={rating === String(star)}
                    onChange={(e) => setRating(e.target.value)}
                    aria-label={`${star} ${star === 1 ? 'star' : 'stars'}`}
                    className="peer absolute inset-0 w-full h-full opacity-0 cursor-pointer disabled:cursor-not-allowed"
                  />
                  <span className="w-full min-h-12 px-gutter-md rounded-tile bg-surface border border-outline flex items-center justify-center gap-1 font-label text-label-md text-on-surface peer-checked:bg-primary peer-checked:text-on-primary peer-checked:border-primary peer-focus-visible:ring-2 peer-focus-visible:ring-primary peer-disabled:opacity-60">
                    <span>{star}</span>
                    <span aria-hidden="true">★</span>
                  </span>
                </label>
              ))}
            </div>
          </fieldset>
        ) : null}

        {/* 6. Message */}
        <div className="flex flex-col gap-gutter-xs">
          <label htmlFor="cf-message" className="font-label text-label-md text-on-surface">
            Message <span className="text-on-surface-variant font-normal">(required)</span>
          </label>
          <textarea
            ref={messageRef}
            id="cf-message"
            name="message"
            required
            minLength={10}
            maxLength={CONTACT_MESSAGE_MAX}
            rows={5}
            disabled={isDisabled}
            value={message}
            onChange={(e) => {
              const nextVal = e.target.value;
              setMessage(nextVal);
              if (errors.message) {
                setErrors((prev) => ({ ...prev, message: validateMessageField(nextVal) }));
              }
            }}
            onBlur={handleBlurMessage}
            aria-invalid={errors.message ? 'true' : undefined}
            aria-describedby={errors.message ? 'cf-message-count cf-message-error' : 'cf-message-count'}
            placeholder="Share details, steps, or suggestions (10 to 2,000 characters)..."
            className={`w-full min-h-[132px] px-gutter-md py-gutter-sm rounded-tile bg-surface border border-outline font-body text-body-md text-on-surface placeholder:text-on-surface-variant focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:opacity-60 disabled:cursor-not-allowed ${
              errors.message ? 'border-tangerine' : ''
            }`}
          />
          <div className="flex items-center justify-between gap-gutter-sm">
            <span id="cf-message-count" className="font-label text-label-sm text-on-surface-variant tabular-nums">
              {message.length.toLocaleString('en-US')} / {CONTACT_MESSAGE_MAX.toLocaleString('en-US')} characters
            </span>
          </div>
          {errors.message ? (
            <p id="cf-message-error" role="alert" className="font-body text-body-sm text-on-surface font-medium">
              {errors.message}
            </p>
          ) : null}
        </div>

        {/* 7. Hidden honeypot checkbox named botcheck */}
        <input
          ref={botcheckRef}
          type="checkbox"
          name="botcheck"
          tabIndex={-1}
          aria-hidden="true"
          autoComplete="off"
          className="absolute top-0 left-0 w-px h-px overflow-hidden opacity-0 pointer-events-none m-0 p-0 border-0"
        />

        {/* 8. Hidden fields */}
        {accessKey ? <input type="hidden" name="access_key" value={accessKey} /> : null}
        <input type="hidden" name="subject" value={subjectValue} />
        <input type="hidden" name="_subject" value={subjectValue} />
        <input type="hidden" name="_template" value="table" />
        <input type="hidden" name="_replyto" value={email.trim()} />
        <input type="hidden" name="from_name" value="LetterLoupe contact form" />
        <input type="hidden" name="browser" value={clientEnv.browser} />
        <input type="hidden" name="screen_size" value={clientEnv.screenSize} />

        {/* Submit & live feedback */}
        <div className="flex flex-col gap-gutter-sm">
          <button
            type="submit"
            disabled={isDisabled}
            className="w-full sm:w-auto sm:self-start min-h-12 px-gutter-xl rounded-full bg-primary text-on-primary border-b-4 border-primary-edge font-label text-label-lg hover:opacity-95 active:translate-y-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 transition-transform duration-tile-press disabled:opacity-55 disabled:cursor-not-allowed cursor-pointer"
          >
            {submitting ? 'Sending…' : 'Send message'}
          </button>

          <div
            role="status"
            aria-live="polite"
            className={
              statusMessage
                ? `rounded-tile border px-gutter-md py-gutter-sm font-body text-body-md ${
                    statusKind === 'success'
                      ? 'bg-surface border-primary text-on-surface'
                      : 'bg-surface border-tangerine text-on-surface font-medium'
                  }`
                : 'sr-only'
            }
          >
            {statusMessage}
          </div>

          <p className="font-body text-body-sm text-on-surface-variant text-pretty">
            We use your email only to reply. Messages are delivered by our form service. See the{' '}
            <a href="/privacy/" className="text-primary underline hover:opacity-85">
              Privacy Policy
            </a>
            .
          </p>
          <p className="font-body text-body-sm text-on-surface-variant text-pretty">
            Your browser user agent and screen size are included with your submission to help reproduce display issues.
          </p>
        </div>
      </form>
    </div>
  );
}
