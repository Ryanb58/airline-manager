interface InstallPrompt extends Event {
  prompt(): Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}

let pending: InstallPrompt | undefined
const offered = 'bluejay.install-offered'

export function standalone() {
  return (
    matchMedia(
      '(display-mode: standalone), (display-mode: minimal-ui), (display-mode: window-controls-overlay)',
    ).matches || (navigator as Navigator & { standalone?: boolean }).standalone === true
  )
}

// A browser preference, not part of the airline save. Imports and resets must not revive the prompt.
export function rememberOffer() {
  try {
    localStorage.setItem(offered, '1')
  } catch {
    try {
      sessionStorage.setItem(offered, '1')
    } catch {
      /* Private browsing */
    }
  }
}

export function shouldOffer() {
  if (standalone() || location.hash === '#lab') return false
  try {
    return !localStorage.getItem(offered) && !sessionStorage.getItem(offered)
  } catch {
    try {
      return !sessionStorage.getItem(offered)
    } catch {
      return true
    }
  }
}

if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault()
    pending = event as InstallPrompt
  })
  window.addEventListener('appinstalled', () => {
    pending = undefined
    rememberOffer()
  })
  if (standalone()) rememberOffer()

  if (import.meta.env.PROD && 'serviceWorker' in navigator) {
    navigator.serviceWorker
      .register('/sw.js', { updateViaCache: 'none' })
      .catch((error) => console.warn('Bluejay offline mode unavailable:', error))
  }
}

/** Invoke directly from the player's gesture. Never follow a native dismissal with another pitch. */
export async function install() {
  const prompt = pending
  try {
    if (prompt) {
      pending = undefined
      await prompt.prompt()
      return (await prompt.userChoice).outcome
    }
    const browser = navigator as Navigator & { install?: () => Promise<unknown> }
    if (typeof browser.install === 'function') {
      await browser.install()
      return 'accepted'
    }
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') return 'dismissed'
  }
  return 'manual'
}
