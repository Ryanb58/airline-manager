import { useEffect, useRef, useState } from 'react'
import { Download, EllipsisVertical, Plane, Share, Smartphone, SquarePlus } from 'lucide-react'
import { install, rememberOffer } from './install'
import './install.css'

function platform() {
  const ua = navigator.userAgent
  if (/iPhone|iPod|iPad/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1)) return 'ios'
  if (/Android|Mobile/.test(ua)) return 'android'
  if (/Macintosh/.test(ua) && /Safari/.test(ua) && !/Chrome|Chromium/.test(ua)) return 'safari'
  return 'desktop'
}

function Steps({ device }: { device: ReturnType<typeof platform> }) {
  switch (device) {
    case 'ios':
      return (
        <>
          <li>
            In Safari, tap <Share /> <b>Share</b>. You may need to open the page menu first.
          </li>
          <li>
            Scroll down and tap <SquarePlus /> <b>Add to Home Screen</b>.
          </li>
          <li>
            Turn on <b>Open as Web App</b> if shown, then tap <b>Add</b>.
          </li>
        </>
      )
    case 'android':
      return (
        <>
          <li>
            In Chrome, tap <EllipsisVertical /> next to the address bar.
          </li>
          <li>
            Choose <b>Install and create shortcut</b> or <b>Add to Home screen</b>.
          </li>
          <li>
            Tap <b>Install</b> and confirm.
          </li>
        </>
      )
    case 'safari':
      return (
        <>
          <li>
            In Safari, click <Share /> <b>Share</b> in the toolbar.
          </li>
          <li>
            Choose <b>Add to Dock</b>, then click <b>Add</b>.
          </li>
        </>
      )
    default:
      return (
        <>
          <li>
            Open Airline Manager in Chrome and click <EllipsisVertical /> in the top right.
          </li>
          <li>
            Under <b>Cast, save, and share</b>, choose <b>Install page as app</b>.
          </li>
          <li>
            Confirm with <b>Install</b>.
          </li>
        </>
      )
  }
}

export function InstallOffer({ close }: { close: () => void }) {
  const ref = useRef<HTMLDialogElement>(null)
  const title = useRef<HTMLHeadingElement>(null)
  const [manual, setManual] = useState(false)
  const [busy, setBusy] = useState(false)
  const device = platform()
  const mobile = device === 'ios' || device === 'android'
  useEffect(() => {
    const el = ref.current!
    el.showModal()
    rememberOffer()
    return () => el.close()
  }, [])
  useEffect(() => {
    title.current?.focus({ preventScroll: true })
    ref.current?.scrollTo(0, 0)
  }, [manual])
  useEffect(() => {
    window.addEventListener('appinstalled', close)
    return () => window.removeEventListener('appinstalled', close)
  }, [close])
  async function add() {
    if (busy) return
    setBusy(true)
    const result = await install()
    if (result === 'manual') {
      setManual(true)
      setBusy(false)
    } else close()
  }
  return (
    <dialog
      className="boarding install-offer"
      aria-labelledby="install-title"
      aria-describedby="install-info"
      ref={ref}
      onCancel={(e) => {
        e.preventDefault()
        close()
      }}
    >
      <div className="install-sky" aria-hidden="true">
        <svg viewBox="0 0 380 146" preserveAspectRatio="none">
          <path
            fill="#ffffff85"
            d="M0 64Q21 29 47 56Q67 49 77 66H0M380 32Q353 14 340 32Q315 22 307 42H380Z"
          />
          <path
            fill="#ffffffb0"
            d="M0 91Q21 77 44 92Q76 72 104 111L251 119Q264 88 299 101Q324 68 348 88Q363 75 380 77V146H0Z"
          />
          <path
            d="M32 98Q86 24 155 69T310 64"
            stroke="#408ce0"
            strokeDasharray="4 6"
            strokeWidth="2"
            strokeLinecap="round"
            fill="none"
          />
          <circle cx="32" cy="98" r="5" fill="#1762ee" stroke="white" strokeWidth="2" />
          <path
            fill="white"
            d="M0 126Q15 105 41 114Q75 76 109 117Q132 101 158 129H219Q238 111 276 121Q300 81 339 111Q353 98 380 105V147H0Z"
          />
        </svg>
        <Plane size={27} fill="currentColor" />
        <img src="/logo.svg" alt="" width="86" height="86" />
      </div>
      <div className="install-body" aria-live="polite">
        <h2 id="install-title" ref={title} tabIndex={-1}>
          {manual
            ? 'How to install Airline Manager'
            : mobile
              ? 'Add Airline Manager to your Home Screen?'
              : 'Install Airline Manager as an app?'}
        </h2>
        {manual ? (
          <>
            <ol id="install-info">
              <Steps device={device} />
            </ol>
            <button className="btn" onClick={close}>
              Got it
            </button>
          </>
        ) : (
          <>
            <p id="install-info">
              Open your airline in one {mobile ? 'tap' : 'click'} and play offline, even in airplane mode.
            </p>
            <button className="btn" onClick={add} disabled={busy}>
              {mobile ? <Smartphone /> : <Download />}
              {mobile ? 'Add to Home Screen' : 'Install Airline Manager'}
            </button>
            <button className="install-later" onClick={close}>
              Not now
            </button>
          </>
        )}
      </div>
    </dialog>
  )
}
