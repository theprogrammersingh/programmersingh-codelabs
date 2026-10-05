import { useEffect, useState, type ReactNode } from 'react'
import { useRegisterSW } from 'virtual:pwa-register/react'
import './PwaPrompts.scss'

interface BeforeInstallPromptEvent extends Event {
  prompt(): Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}

const DISMISS_KEY = 'codelabs.install-dismissed'
// Give people time to read before asking them to install anything.
const INSTALL_HINT_DELAY = 30_000

const readDismissed = () => {
  try {
    return localStorage.getItem(DISMISS_KEY) === '1'
  } catch {
    return false
  }
}

const rememberDismissed = () => {
  try {
    localStorage.setItem(DISMISS_KEY, '1')
  } catch {
    // Worst case the hint shows again next visit.
  }
}

const isStandalone = () =>
  window.matchMedia('(display-mode: standalone)').matches ||
  (navigator as Navigator & { standalone?: boolean }).standalone === true

// iOS Safari has no install API, so it gets a manual hint. Other iOS browsers can't install at all.
const isIosSafari = () => {
  const ua = navigator.userAgent
  const ios = /iP(hone|ad|od)/.test(ua) || (ua.includes('Macintosh') && navigator.maxTouchPoints > 1)
  return ios && /Safari/.test(ua) && !/CriOS|FxiOS|EdgiOS/.test(ua)
}

export default function PwaPrompts() {
  const {
    needRefresh: [needRefresh, setNeedRefresh],
    updateServiceWorker,
  } = useRegisterSW()

  const [installEvent, setInstallEvent] = useState<BeforeInstallPromptEvent | null>(null)
  const [iosHint, setIosHint] = useState(false)
  const [settled, setSettled] = useState(false)
  const [dismissed, setDismissed] = useState(readDismissed)

  useEffect(() => {
    if (dismissed || isStandalone()) return

    const onPrompt = (e: Event) => {
      e.preventDefault()
      setInstallEvent(e as BeforeInstallPromptEvent)
    }
    const onInstalled = () => setInstallEvent(null)
    window.addEventListener('beforeinstallprompt', onPrompt)
    window.addEventListener('appinstalled', onInstalled)

    const ios = isIosSafari()
    const timer = window.setTimeout(() => {
      setSettled(true)
      if (ios) setIosHint(true)
    }, INSTALL_HINT_DELAY)

    return () => {
      window.removeEventListener('beforeinstallprompt', onPrompt)
      window.removeEventListener('appinstalled', onInstalled)
      window.clearTimeout(timer)
    }
  }, [dismissed])

  const dismissInstall = () => {
    rememberDismissed()
    setDismissed(true)
    setInstallEvent(null)
    setIosHint(false)
  }

  const install = async () => {
    if (!installEvent) return
    await installEvent.prompt()
    await installEvent.userChoice
    setInstallEvent(null)
  }

  if (needRefresh) {
    return (
      <Toast title="New version ready">
        <p>Reload to pick up the latest codelabs and fixes. Your progress stays.</p>
        <div className="toast__actions">
          <button type="button" className="btn" onClick={() => updateServiceWorker(true)}>
            Reload
          </button>
          <button type="button" className="btn btn--quiet" onClick={() => setNeedRefresh(false)}>
            Later
          </button>
        </div>
      </Toast>
    )
  }

  if (dismissed) return null

  if (installEvent && settled) {
    return (
      <Toast title="Install as an app">
        <p>Keeps codelabs you've opened readable offline. Useful on conference wifi.</p>
        <div className="toast__actions">
          <button type="button" className="btn" onClick={install}>
            Install
          </button>
          <button type="button" className="btn btn--quiet" onClick={dismissInstall}>
            Not now
          </button>
        </div>
      </Toast>
    )
  }

  if (iosHint) {
    return (
      <Toast title="Add to Home Screen">
        <p>
          Tap <strong>Share</strong>, then <strong>Add to Home Screen</strong>. Codelabs you've opened will work
          offline.
        </p>
        <div className="toast__actions">
          <button type="button" className="btn btn--quiet" onClick={dismissInstall}>
            Got it
          </button>
        </div>
      </Toast>
    )
  }

  return null
}

function Toast({ title, children }: { title: string; children: ReactNode }) {
  return (
    <aside className="toast" role="status" aria-label={title}>
      <p className="toast__title">{title}</p>
      {children}
    </aside>
  )
}
