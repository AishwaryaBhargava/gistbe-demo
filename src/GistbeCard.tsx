import { useState, useEffect, useRef } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import getTheGistIcon from './assets/get-the-gist.png'
import gotTheGistIcon from './assets/got-the-gist.png'

type State = 'idle' | 'loading' | 'playing' | 'done'

const BARS = 28

const lotData = {
  number: 'Lot 142',
  category: 'Studio Ceramics',
  title: 'Glazed Stoneware Vase',
  subtitle: 'Mid-Century American, circa 1962',
  currentBid: '$1,850',
  estimate: '$1,200 — $2,400',
  bids: 14,
  timeLeft: '2h 18m',
  gist: "This vase is a clean example of mid-century American studio pottery. The maker's mark is intact on the base, the glaze is hairline-free, and provenance traces directly to a Chicago estate collection. Bidding sits just above the estimate midpoint with 14 bids — solid floor interest. If you have been watching this lot, now is the window.",
}

// Speaks the gist text and returns a cleanup function
function speakGist(
  onStart: () => void,
  onProgress: (pct: number) => void,
  onEnd: () => void
): () => void {
  window.speechSynthesis.cancel()
  const utterance = new SpeechSynthesisUtterance(lotData.gist)
  utterance.rate = 0.92
  utterance.pitch = 1.0

  // Pick a natural voice if available
  const voices = window.speechSynthesis.getVoices()
  const preferred = voices.find(v =>
    v.lang.startsWith('en') && (v.name.includes('Google') || v.name.includes('Samantha') || v.name.includes('Alex') || v.name.includes('Daniel'))
  )
  if (preferred) utterance.voice = preferred

  // Estimate duration from word count: ~140 words/min at rate 0.92
  const wordCount = lotData.gist.split(' ').length
  const estimatedMs = (wordCount / 140) * 60000 / 0.92

  let startTime: number
  let rafId: number

  utterance.onstart = () => {
    startTime = Date.now()
    onStart()
    const tick = () => {
      const elapsed = Date.now() - startTime
      const pct = Math.min((elapsed / estimatedMs) * 100, 99)
      onProgress(pct)
      rafId = requestAnimationFrame(tick)
    }
    rafId = requestAnimationFrame(tick)
  }

  utterance.onend = () => {
    cancelAnimationFrame(rafId)
    onProgress(100)
    onEnd()
  }

  utterance.onerror = () => {
    cancelAnimationFrame(rafId)
    onEnd()
  }

  window.speechSynthesis.speak(utterance)

  return () => {
    cancelAnimationFrame(rafId)
    window.speechSynthesis.cancel()
  }
}

function WaveformBars({ playing }: { playing: boolean }) {
  // Pre-compute stable per-bar values so they don't change on re-render
  const bars = useRef(
    Array.from({ length: BARS }, (_, i) => ({
      // sine-wave envelope: tall in middle, short at edges
      envelope: Math.sin((i / (BARS - 1)) * Math.PI) * 0.85 + 0.15,
      // stagger phase offset so bars ripple like a wave
      phase: (i / BARS) * Math.PI * 2,
      // slight speed variation per bar
      duration: 0.55 + (i % 5) * 0.07,
    }))
  ).current

  return (
    <div style={{
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      gap: '3px',
      height: '40px',
      padding: '0 4px',
    }}>
      {bars.map((bar, i) => {
        const maxScale = playing ? bar.envelope : 0.08
        const minScale = playing ? bar.envelope * 0.25 : 0.08
        return (
          <motion.div
            key={i}
            style={{
              width: '3px',
              height: '36px',
              borderRadius: '3px',
              background: playing
                ? `rgba(144, 180, 216, ${0.5 + bar.envelope * 0.5})`
                : 'var(--blue-mid)',
              originY: 0.5,
            }}
            animate={playing ? {
              scaleY: [minScale, maxScale, minScale * 1.4, maxScale * 0.7, minScale],
            } : {
              scaleY: 0.08,
            }}
            transition={playing ? {
              duration: bar.duration,
              repeat: Infinity,
              repeatType: 'loop',
              delay: (bar.phase / (Math.PI * 2)) * 0.6,
              ease: [0.45, 0, 0.55, 1],
            } : {
              duration: 0.5,
              ease: 'easeOut',
            }}
          />
        )
      })}
    </div>
  )
}

export default function GistbeCard() {
  const [state, setState] = useState<State>('idle')
  const [bidHovered, setBidHovered] = useState(false)
  const [nextHovered, setNextHovered] = useState(false)
  const cleanupRef = useRef<(() => void) | null>(null)

  useEffect(() => {
    // Prime voices on mount (some browsers need this)
    window.speechSynthesis.getVoices()
    return () => { cleanupRef.current?.() }
  }, [])

  function handleGetGist() {
    if (state !== 'idle') return
    console.log('[Gistbe] interaction:start', { lot: 'lot-142', ts: Date.now() })
    setState('loading')

    // Small delay so loading state is visible before speech starts
    setTimeout(() => {
      const cleanup = speakGist(
        () => {
          setState('playing')
          console.log('[Gistbe] audio:play', { lot: 'lot-142' })
        },
        () => {},
        () => {
          setTimeout(() => {
            setState('done')
            console.log('[Gistbe] audio:complete', { lot: 'lot-142', action: 'summary_shown' })
          }, 300)
        }
      )
      cleanupRef.current = cleanup
    }, 600)
  }

  function handleReplay() {
    cleanupRef.current?.()
    setState('idle')
    console.log('[Gistbe] interaction:replay', { lot: 'lot-142' })
    setTimeout(handleGetGist, 120)
  }

  const isPlaying = state === 'playing'
  const isDone = state === 'done'
  const isLoading = state === 'loading'

  return (
    <div style={{
      width: '100%',
      maxWidth: '400px',
      display: 'flex',
      flexDirection: 'column',
      gap: '0px',
    }}>

      {/* Lot card */}
      <motion.div
        animate={{ opacity: isPlaying ? 0.88 : 1 }}
        transition={{ duration: 0.5 }}
        style={{
          background: 'var(--surface)',
          borderRadius: 'var(--radius-lg)',
          boxShadow: 'var(--shadow-card)',
          overflow: 'hidden',
          border: '1px solid var(--border)',
        }}
      >
        {/* Image area */}
        <div style={{
          height: '210px',
          background: 'linear-gradient(145deg, #D8E9F4 0%, #B8D3E8 40%, #92B8D6 100%)',
          position: 'relative',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          overflow: 'hidden',
        }}>
          <div style={{ fontSize: '80px', opacity: 0.85, filter: 'drop-shadow(0 4px 12px rgba(20,44,75,0.15))' }}>🏺</div>
          <div style={{
            position: 'absolute',
            top: '14px',
            left: '16px',
            background: 'rgba(20,44,75,0.75)',
            backdropFilter: 'blur(6px)',
            color: '#fff',
            fontSize: '11px',
            fontWeight: 500,
            letterSpacing: '0.05em',
            padding: '4px 10px',
            borderRadius: '20px',
          }}>
            {lotData.number}
          </div>
          <div style={{
            position: 'absolute',
            top: '14px',
            right: '16px',
            background: 'rgba(255,255,255,0.85)',
            backdropFilter: 'blur(6px)',
            color: 'var(--text-secondary)',
            fontSize: '11px',
            fontWeight: 500,
            padding: '4px 10px',
            borderRadius: '20px',
          }}>
            {lotData.timeLeft} left
          </div>
        </div>

        {/* Card body */}
        <div style={{ padding: '18px 20px 20px' }}>
          <div style={{ fontSize: '11px', color: 'var(--text-muted)', letterSpacing: '0.07em', textTransform: 'uppercase', marginBottom: '5px' }}>
            {lotData.category}
          </div>
          <h2 style={{
            fontFamily: "'DM Serif Display', serif",
            fontSize: '20px',
            fontWeight: 400,
            color: 'var(--navy)',
            lineHeight: 1.25,
            marginBottom: '3px',
          }}>
            {lotData.title}
          </h2>
          <p style={{ fontSize: '13px', color: 'var(--text-muted)', marginBottom: '16px' }}>
            {lotData.subtitle}
          </p>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: '18px' }}>
            <div>
              <div style={{ fontSize: '11px', color: 'var(--text-muted)', letterSpacing: '0.06em', textTransform: 'uppercase', marginBottom: '3px' }}>Current bid</div>
              <div style={{ fontSize: '24px', fontWeight: 500, color: 'var(--navy)', lineHeight: 1 }}>{lotData.currentBid}</div>
            </div>
            <div style={{ textAlign: 'right' }}>
              <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginBottom: '2px' }}>Est. {lotData.estimate}</div>
              <div style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>{lotData.bids} bids</div>
            </div>
          </div>

          {/* Gistbe zone */}
          <div style={{
            borderTop: '1px solid var(--border-soft)',
            paddingTop: '16px',
          }}>
            {/* Label */}
            <div style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              marginBottom: '10px',
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                <div style={{ width: '6px', height: '6px', borderRadius: '50%', background: 'var(--blue-accent)' }} />
                <span style={{ fontSize: '11px', fontWeight: 500, letterSpacing: '0.08em', textTransform: 'uppercase', color: 'var(--text-muted)' }}>
                  Gistbe
                </span>
              </div>
              {isDone && (
                <motion.button
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  onClick={handleReplay}
                  style={{
                    background: 'none',
                    border: 'none',
                    cursor: 'pointer',
                    fontSize: '12px',
                    color: 'var(--text-muted)',
                    padding: '2px 0',
                    fontFamily: 'inherit',
                  }}
                >
                  Replay
                </motion.button>
              )}
            </div>

            {/* CTA Button */}
            <motion.button
              onClick={handleGetGist}
              disabled={state !== 'idle'}
              animate={{
                background: isDone ? 'var(--navy)' : isLoading || isPlaying ? 'var(--blue-light)' : 'var(--surface)',
                borderColor: isDone ? 'var(--navy)' : isLoading || isPlaying ? 'var(--blue-mid)' : 'var(--border)',
                color: isDone ? '#ffffff' : 'var(--navy)',
              }}
              transition={{ duration: 0.35 }}
              style={{
                width: '100%',
                padding: '11px 0',
                borderRadius: 'var(--radius-sm)',
                border: '1px solid var(--border)',
                cursor: state === 'idle' ? 'pointer' : 'default',
                fontFamily: 'inherit',
                fontSize: '14px',
                fontWeight: 500,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '10px',
                transition: 'box-shadow 0.2s',
              }}
            >
              {/* Icon */}
              <motion.img
                src={isDone ? gotTheGistIcon : getTheGistIcon}
                alt=""
                animate={{ opacity: isLoading ? 0.5 : 1 }}
                style={{ width: '22px', height: '22px', objectFit: 'contain' }}
              />

              {/* Label */}
              <AnimatePresence mode="wait">
                {state === 'idle' && (
                  <motion.span key="idle" initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -4 }} transition={{ duration: 0.2 }}>
                    Get the Gist
                  </motion.span>
                )}
                {(state === 'loading') && (
                  <motion.span key="loading" initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -4 }} transition={{ duration: 0.2 }}>
                    Getting the Gist...
                  </motion.span>
                )}
                {state === 'playing' && (
                  <motion.span key="playing" initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -4 }} transition={{ duration: 0.2 }}>
                    Getting the Gist...
                  </motion.span>
                )}
                {state === 'done' && (
                  <motion.span key="done" initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -4 }} transition={{ duration: 0.2 }}>
                    Got the Gist
                  </motion.span>
                )}
              </AnimatePresence>
            </motion.button>

            {/* Waveform + progress */}
            <AnimatePresence>
              {(isPlaying || isLoading) && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  style={{ overflow: 'hidden', marginTop: '12px' }}
                >
                  <WaveformBars playing={isPlaying} />
                </motion.div>
              )}
            </AnimatePresence>

            {/* Post-audio summary + actions */}
            <AnimatePresence>
              {isDone && (
                <motion.div
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.5, delay: 0.35 }}
                  style={{ marginTop: '14px' }}
                >
                  <p style={{
                    fontSize: '13.5px',
                    color: 'var(--text-secondary)',
                    lineHeight: 1.65,
                    borderLeft: '2px solid var(--blue-accent)',
                    paddingLeft: '12px',
                    marginBottom: '14px',
                  }}>
                    {lotData.gist}
                  </p>

                  <motion.div
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.4, delay: 0.6 }}
                    style={{ display: 'flex', gap: '8px' }}
                  >
                    {/* Place Bid - with social proof tooltip */}
                    <div style={{ flex: 1, position: 'relative' }}>
                      <motion.button
                        onHoverStart={() => setBidHovered(true)}
                        onHoverEnd={() => setBidHovered(false)}
                        whileHover={{
                          scale: 1.03,
                          boxShadow: '0 6px 20px rgba(20,44,75,0.35)',
                          background: '#1a3a63',
                        }}
                        whileTap={{ scale: 0.97 }}
                        transition={{ type: 'spring', stiffness: 400, damping: 20 }}
                        style={{
                          width: '100%',
                          background: 'var(--navy)',
                          color: '#fff',
                          border: 'none',
                          borderRadius: 'var(--radius-sm)',
                          padding: '12px 0',
                          fontFamily: 'inherit',
                          fontSize: '14px',
                          fontWeight: 500,
                          cursor: 'pointer',
                          letterSpacing: '0.02em',
                          boxShadow: '0 2px 8px rgba(20,44,75,0.2)',
                        }}
                      >
                        Place Bid
                      </motion.button>

                      {/* Social proof tooltip */}
                      <AnimatePresence>
                        {bidHovered && (
                          <motion.div
                            initial={{ opacity: 0, y: 6, scale: 0.97 }}
                            animate={{ opacity: 1, y: 0, scale: 1 }}
                            exit={{ opacity: 0, y: 4, scale: 0.97 }}
                            transition={{ duration: 0.18 }}
                            style={{
                              position: 'absolute',
                              bottom: 'calc(100% + 10px)',
                              left: '0',
                              background: 'var(--navy)',
                              color: '#fff',
                              borderRadius: '10px',
                              padding: '10px 14px',
                              width: '210px',
                              boxShadow: '0 8px 24px rgba(20,44,75,0.25)',
                              zIndex: 10,
                              pointerEvents: 'none',
                            }}
                          >
                            {/* Arrow */}
                            <div style={{
                              position: 'absolute',
                              bottom: '-5px',
                              left: '24px',
                              width: '10px',
                              height: '10px',
                              background: 'var(--navy)',
                              rotate: '45deg',
                              borderRadius: '2px',
                            }} />
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', position: 'relative' }}>
                              <div style={{ display: 'flex', alignItems: 'center', gap: '7px', fontSize: '12px' }}>
                                <span style={{ fontSize: '14px' }}>👁</span>
                                <span style={{ opacity: 0.85 }}>3 people watching this lot</span>
                              </div>
                              <div style={{ display: 'flex', alignItems: 'center', gap: '7px', fontSize: '12px' }}>
                                <span style={{ fontSize: '14px' }}>⏱</span>
                                <span style={{ opacity: 0.85 }}>Last bid 4 mins ago</span>
                              </div>
                              <div style={{ display: 'flex', alignItems: 'center', gap: '7px', fontSize: '12px' }}>
                                <span style={{ fontSize: '14px' }}>✓</span>
                                <span style={{ opacity: 0.85 }}>Within estimate range</span>
                              </div>
                            </div>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>

                    {/* Next Lot - with preview tooltip */}
                    <div style={{ flex: 1, position: 'relative' }}>
                      <motion.button
                        onHoverStart={() => setNextHovered(true)}
                        onHoverEnd={() => setNextHovered(false)}
                        whileHover={{
                          scale: 1.03,
                          background: 'var(--blue-mid)',
                          boxShadow: '0 4px 12px rgba(20,44,75,0.10)',
                        }}
                        whileTap={{ scale: 0.97 }}
                        transition={{ type: 'spring', stiffness: 400, damping: 20 }}
                        style={{
                          width: '100%',
                          background: 'var(--blue-light)',
                          color: 'var(--navy)',
                          border: '1px solid var(--blue-mid)',
                          borderRadius: 'var(--radius-sm)',
                          padding: '12px 0',
                          fontFamily: 'inherit',
                          fontSize: '14px',
                          fontWeight: 400,
                          cursor: 'pointer',
                        }}
                      >
                        Next Lot
                      </motion.button>

                      {/* Next lot preview tooltip */}
                      <AnimatePresence>
                        {nextHovered && (
                          <motion.div
                            initial={{ opacity: 0, y: 6, scale: 0.97 }}
                            animate={{ opacity: 1, y: 0, scale: 1 }}
                            exit={{ opacity: 0, y: 4, scale: 0.97 }}
                            transition={{ duration: 0.18 }}
                            style={{
                              position: 'absolute',
                              bottom: 'calc(100% + 10px)',
                              right: '0',
                              background: 'var(--surface)',
                              borderRadius: '10px',
                              padding: '10px 12px',
                              width: '190px',
                              boxShadow: '0 8px 24px rgba(20,44,75,0.18)',
                              border: '1px solid var(--border)',
                              zIndex: 10,
                              pointerEvents: 'none',
                            }}
                          >
                            {/* Arrow */}
                            <div style={{
                              position: 'absolute',
                              bottom: '-5px',
                              right: '24px',
                              width: '10px',
                              height: '10px',
                              background: 'var(--surface)',
                              rotate: '45deg',
                              borderRadius: '2px',
                              border: '1px solid var(--border)',
                              clipPath: 'polygon(100% 0, 100% 100%, 0 100%)',
                            }} />
                            <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
                              <div style={{
                                width: '36px',
                                height: '36px',
                                borderRadius: '6px',
                                background: 'linear-gradient(135deg, #D8E9F4, #92B8D6)',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                fontSize: '18px',
                                flexShrink: 0,
                              }}>🪆</div>
                              <div>
                                <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginBottom: '2px' }}>Up next · Lot 143</div>
                                <div style={{ fontSize: '13px', fontWeight: 500, color: 'var(--navy)', lineHeight: 1.2 }}>Russian Lacquer Box</div>
                                <div style={{ fontSize: '12px', color: 'var(--text-secondary)', marginTop: '2px' }}>Est. $400 — $600</div>
                              </div>
                            </div>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>
                  </motion.div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </motion.div>

      {/* Dev note */}
      <p style={{
        textAlign: 'center',
        fontSize: '11px',
        color: 'var(--text-muted)',
        marginTop: '16px',
        letterSpacing: '0.03em',
      }}>
        Gistbe interaction demo &middot; Gracespar Technologies
      </p>
    </div>
  )
}