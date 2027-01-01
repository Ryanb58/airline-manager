import { useEffect, useRef, useState } from 'react'
import { Download, Mail, Share2 } from 'lucide-react'
import { Aircraft } from './Aircraft'
import { Pin, Portrait } from './StoryArt'
import { cast, type Ticket } from './stories'
import { useUI } from './ui'

// The card never uploads the flight log. Rasterize only what is shown in
// the preview, on demand; no server, network font, or save data in the file.
function Print({ ticket }: { ticket: Ticket }) {
  const { s, notify } = useUI()
  const root = useRef<SVGSVGElement>(null)
  const [image, setImage] = useState<File | null>(null)
  const [error, setError] = useState(false)
  const { index, chapter, path, gold } = ticket
  const who = cast[index],
    part = who.chapters[chapter]
  const destination = path.at(-1)!
  const name = s.name.slice(0, 21)
  useEffect(() => {
    let live = true
    const card = root.current!
    const bitmap = new Image()
    const fail = () => {
      if (live) setError(true)
    }
    bitmap.onerror = fail
    bitmap.onload = () => {
      if (!live) return
      const canvas = document.createElement('canvas')
      canvas.width = 1200
      canvas.height = 900
      const ctx = canvas.getContext('2d')
      if (!ctx) return fail()
      ctx.drawImage(bitmap, 0, 0, 1200, 900)
      canvas.toBlob((blob) => {
        if (!blob) return fail()
        if (live)
          setImage(
            new File([blob], `Airmail-${destination}-${index + 1}-${chapter + 1}.png`, { type: 'image/png' }),
          )
      })
    }
    bitmap.src =
      'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(new XMLSerializer().serializeToString(card))
    return () => {
      live = false
    }
  }, [ticket, name, s.color, gold])
  function save() {
    if (!image) return
    const link = document.createElement('a')
    link.href = URL.createObjectURL(image)
    link.download = image.name
    link.click()
    setTimeout(() => URL.revokeObjectURL(link.href), 30000)
  }
  return (
    <div className="stack">
      <svg
        ref={root}
        viewBox="0 0 600 450"
        width={1200}
        height={900}
        style={{ width: '100%', height: 'auto', borderRadius: 15 }}
        role="img"
        aria-label={`${name} · ${who.name} · ${part.title}`}
        fontFamily="sans-serif"
        fontWeight={700}
        fill="#102e54"
      >
        <defs>
          <pattern
            id="post-stripe"
            width="88"
            height="88"
            patternUnits="userSpaceOnUse"
            patternTransform="rotate(35)"
          >
            <rect width="88" height="88" fill="#fff6d9" />
            <path fill="#e45540" d="M0 0h28v88H0z" />
            <path fill="#1c66ba" d="M44 0h28v88H44z" />
          </pattern>
          <linearGradient id="post-sea" x2="0" y2="1">
            <stop stopColor="#55b5ff" />
            <stop offset="1" stopColor="#f9fbe2" />
          </linearGradient>
          <clipPath id="mail-face">
            <circle cx="85" cy="352" r="49" />
          </clipPath>
        </defs>
        <rect width="600" height="450" fill="url(#post-stripe)" />
        <path fill="#fff6dc" d="M13 13H587V437H13Z" />
        <path fill="url(#post-sea)" d="M13 13H587V263H13Z" />
        <circle cx="464" cy="155" r="84" fill="#ffdc76" />
        <path
          fill="white"
          d="M13 140q18-16 37-11 39-48 87-5 46-1 58 16zM361 96q8-13 30-10 30-41 64-5 17-3 30 15zM326 213q46-45 87-31 47-52 89-6 23-11 44 13 24-11 41 1v23z"
        />
        <path fill="#569fbc" d="M13 230l79-19 49 21 83-15 60 28 119-40 29 19 47-12 37 20 71-28v59H13Z" />
        <path fill="#123a68" d="M13 237H587V284H13Z" />
        <text
          x="38"
          y="58"
          fontSize="28"
          textLength={name.length > 16 ? 305 : undefined}
          lengthAdjust="spacingAndGlyphs"
        >
          {name}
        </text>
        <text x="38" y="84" letterSpacing="3" fontSize="14">
          AIRLINE MANAGER
        </text>
        <g transform="translate(60 69) rotate(-7 170 86)">
          <svg width="342" height="164" viewBox="0 0 342 164">
            <Aircraft model={0} color={s.color} />
          </svg>
        </g>
        <g transform="rotate(8 496 129)">
          <path
            d="M433 52H558V196H433Z"
            fill="#fffbf0"
            stroke="#fffbf0"
            strokeWidth="10"
            strokeDasharray="6 5"
          />
          <path d="M441 59H550V189H441Z" fill={gold ? '#ffda83' : '#c9e2ff'} />
          <g transform="translate(448 62)">
            <Pin index={index} chapter={chapter} size={94} />
          </g>
          <text x="495" y="177" textAnchor="middle" fontSize="21">
            {destination}
          </text>
        </g>
        <text x="38" y="269" fontSize="24" fill="white" letterSpacing="2">
          {path.join('  →  ')}
        </text>
        <text x="561" y="267" textAnchor="end" fontSize="17" fill="#ffdf9b">
          CHAPTER {chapter + 1} / 3
        </text>
        <g clipPath="url(#mail-face)">
          <g transform="translate(35 302)">
            <Portrait index={index} size={100} />
          </g>
        </g>
        <text x="151" y="332" fill="#8b4726" fontSize="20">
          {who.name}
        </text>
        <text x="151" y="367" fontSize={part.title.length > 25 ? 23 : 27}>
          {part.title}
        </text>
        <text x="151" y="395" fontSize="19" fill="#4f657d">
          {part.gift}
        </text>
      </svg>
      {error ? (
        <p>Can’t export here. You can screenshot this card instead.</p>
      ) : (
        <div className="stActions">
          <button className="soft" disabled={!image} onClick={save}>
            <Download size={18} />
            Save PNG
          </button>
          {image && navigator.canShare?.({ files: [image] }) && (
            <button
              className="btn"
              onClick={async () => {
                try {
                  await navigator.share({ files: [image] })
                } catch (e) {
                  if ((e as Error).name !== 'AbortError') notify('Try saving the card instead.')
                }
              }}
            >
              <Share2 size={18} />
              Share
            </button>
          )}
        </div>
      )}
    </div>
  )
}

export function Airmail({ ticket }: { ticket: Ticket }) {
  const [open, setOpen] = useState(false)
  return (
    <>
      <button className="soft" aria-expanded={open} onClick={() => setOpen(!open)}>
        <Mail size={18} />
        {open ? 'Fold postcard' : 'Make a postcard'}
      </button>
      {open && <Print ticket={ticket} />}
    </>
  )
}
