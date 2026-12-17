import { useEffect, useState } from 'react';
import { Download, PlusSquare, Share, Smartphone } from 'lucide-react';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

export default function InstallAppCard() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isIos, setIsIos] = useState(false);
  const [isStandalone, setIsStandalone] = useState(false);
  const [installedNotice, setInstalledNotice] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const standalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      (window.navigator as { standalone?: boolean }).standalone === true;
    setIsStandalone(standalone);

    const ua = window.navigator.userAgent;
    const iosDevice =
      /iPad|iPhone|iPod/.test(ua) ||
      (/Mac|Macintosh/i.test(ua) && window.navigator.maxTouchPoints > 1);
    setIsIos(iosDevice);

    const onBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      (window as unknown as { __llInstallPrompt?: BeforeInstallPromptEvent | null }).__llInstallPrompt =
        e as BeforeInstallPromptEvent;
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };

    const onCachedPrompt = () => {
      const cached = (
        window as unknown as { __llInstallPrompt?: BeforeInstallPromptEvent | null }
      ).__llInstallPrompt;
      if (cached) setDeferredPrompt(cached);
    };

    const onAppInstalled = () => {
      (window as unknown as { __llInstallPrompt?: BeforeInstallPromptEvent | null }).__llInstallPrompt =
        null;
      setDeferredPrompt(null);
      setInstalledNotice(true);
    };

    onCachedPrompt();
    window.addEventListener('beforeinstallprompt', onBeforeInstallPrompt);
    window.addEventListener('ll-install-prompt', onCachedPrompt);
    window.addEventListener('appinstalled', onAppInstalled);
    window.addEventListener('ll-app-installed', onAppInstalled);

    return () => {
      window.removeEventListener('beforeinstallprompt', onBeforeInstallPrompt);
      window.removeEventListener('ll-install-prompt', onCachedPrompt);
      window.removeEventListener('appinstalled', onAppInstalled);
      window.removeEventListener('ll-app-installed', onAppInstalled);
    };
  }, []);

  if (isStandalone) {
    return null;
  }

  const handleInstall = async () => {
    if (!deferredPrompt) return;
    await deferredPrompt.prompt();
    const choice = await deferredPrompt.userChoice;
    if (choice.outcome === 'accepted') {
      setDeferredPrompt(null);
      setInstalledNotice(true);
    }
  };

  if (deferredPrompt) {
    return (
      <article className="rounded-card bg-surface-container-low border border-outline p-gutter-lg md:p-gutter-xl flex flex-col gap-gutter-md">
        <header className="flex items-start gap-gutter-md">
          <div className="w-12 h-12 rounded-tile bg-primary text-on-primary flex items-center justify-center shrink-0">
            <Smartphone size={22} aria-hidden="true" />
          </div>
          <div className="flex flex-col gap-gutter-xs">
            <h2 className="font-headline text-headline-sm text-on-surface">
              Add LetterLoupe to your home screen
            </h2>
            <p className="font-body text-body-md text-on-surface-variant">
              Opens full-screen like an installed app with one-tap access and offline word support.
            </p>
          </div>
        </header>
        <footer>
          <button
            type="button"
            onClick={handleInstall}
            className="w-full inline-flex items-center justify-center gap-gutter-sm min-h-[56px] px-gutter-xl rounded-full bg-primary text-on-primary font-label text-label-lg border-b-4 border-primary-edge hover:opacity-95 active:translate-y-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 transition-transform duration-tile-press cursor-pointer"
          >
            <Download size={20} aria-hidden="true" />
            <span>Install app</span>
          </button>
        </footer>
      </article>
    );
  }

  if (isIos) {
    return (
      <article
        aria-label="Install on iPhone or iPad"
        className="rounded-card bg-surface-container-low border border-outline p-gutter-lg md:p-gutter-xl flex flex-col gap-gutter-md"
      >
        <header className="flex items-start gap-gutter-md">
          <div className="w-12 h-12 rounded-tile bg-primary text-on-primary flex items-center justify-center shrink-0">
            <Share size={22} aria-hidden="true" />
          </div>
          <div className="flex flex-col gap-gutter-xs">
            <h2 className="font-headline text-headline-sm text-on-surface">
              Add LetterLoupe on iPhone &amp; iPad
            </h2>
            <p className="font-body text-body-md text-on-surface-variant">
              Save it to your home screen from Safari&apos;s Share menu.
            </p>
          </div>
        </header>
        <ol className="flex flex-col gap-gutter-sm">
          <li className="rounded-tile bg-surface border border-outline px-gutter-md py-gutter-sm min-h-12 flex items-center gap-gutter-md">
            <span className="w-9 h-9 rounded-sm bg-surface-container-low text-primary flex items-center justify-center shrink-0" aria-hidden="true">
              <Share size={18} />
            </span>
            <span className="font-label text-label-md text-on-surface">
              Tap the Share button in Safari (or tap More first on newer iOS)
            </span>
          </li>
          <li className="rounded-tile bg-surface border border-outline px-gutter-md py-gutter-sm min-h-12 flex items-center gap-gutter-md">
            <span className="w-9 h-9 rounded-sm bg-surface-container-low text-primary flex items-center justify-center shrink-0" aria-hidden="true">
              <PlusSquare size={18} />
            </span>
            <span className="font-label text-label-md text-on-surface">
              Scroll and choose Add to Home Screen, then tap Add
            </span>
          </li>
        </ol>
      </article>
    );
  }

  return (
    <article className="rounded-card bg-surface-container-low border border-outline p-gutter-lg md:p-gutter-xl flex flex-col gap-gutter-sm">
      <div className="flex items-start gap-gutter-md">
        <div className="w-12 h-12 rounded-tile bg-primary text-on-primary flex items-center justify-center shrink-0">
          <Smartphone size={22} aria-hidden="true" />
        </div>
        <div className="flex flex-col gap-gutter-xs">
          <h2 className="font-headline text-headline-sm text-on-surface">
            {installedNotice ? 'LetterLoupe is installed' : 'Works offline as an app'}
          </h2>
          <p className="font-body text-body-md text-on-surface-variant">
            {installedNotice
              ? 'Open LetterLoupe from your home screen or app launcher anytime.'
              : 'When your browser allows installation, an Install app button appears here automatically.'}
          </p>
        </div>
      </div>
    </article>
  );
}
