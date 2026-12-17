import { Link } from '@tanstack/react-router'
import { AlignLeft, Pause, Play, SkipBack, SkipForward, X } from 'lucide-react'
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react'
import { toast } from 'sonner'

import type { Project } from '@/data/projects'
import { cdnImage, formatDuration } from '@/lib/format'
import { audioUrl } from '@/lib/upload-limits'
import { useCatalog } from '@/lib/use-catalog'
import { Cover } from './cover'
import { LyricsPanel } from './lyrics-panel'

/**
 * Archive-wide player. Tracks with an uploaded recording play through a real
 * <audio> element streamed from `/audio/<id>`; tracks without one fall back to
 * a silent preview clock, so queueing, skipping, scrubbing and auto-advance
 * behave the same either way.
 */

type NowPlaying = { project: Project; index: number }

type PlayerContextValue = {
  nowPlaying: NowPlaying | null
  playing: boolean
  position: number
  /** Length of the current track in seconds (from the file when known). */
  duration: number
  /** True while a recording is loading or buffering. */
  buffering: boolean
  /** True when the current track has a real recording. */
  hasAudio: boolean
  play: (project: Project, index?: number) => void
  toggle: () => void
  next: () => void
  prev: () => void
  seek: (seconds: number) => void
  stop: () => void
  isCurrent: (project: Project, index?: number) => boolean
}

const PlayerContext = createContext<PlayerContextValue | null>(null)

export function usePlayer() {
  const ctx = useContext(PlayerContext)
  if (!ctx) throw new Error('usePlayer must be used inside <PlayerProvider>')
  return ctx
}

export function PlayerProvider({ children }: { children: React.ReactNode }) {
  const { artist } = useCatalog()
  const audioRef = useRef<HTMLAudioElement>(null)
  const [nowPlaying, setNowPlaying] = useState<NowPlaying | null>(null)
  const [playing, setPlaying] = useState(false)
  const [position, setPosition] = useState(0)
  const [fileDuration, setFileDuration] = useState<number | null>(null)
  const [buffering, setBuffering] = useState(false)

  const track = nowPlaying?.project.tracks[nowPlaying.index]
  const hasAudio = Boolean(track?.audioId)
  const duration = fileDuration ?? track?.duration ?? 0

  const startTrack = useCallback(
    (project: Project, index: number, autoplay: boolean) => {
      const t = project.tracks[index]
      setNowPlaying({ project, index })
      setPosition(0)
      setFileDuration(null)
      setPlaying(autoplay)
      const el = audioRef.current
      if (!el) return
      if (t?.audioId) {
        setBuffering(autoplay)
        el.src = audioUrl(t.audioId)
        // Called straight from the click so phones allow playback.
        if (autoplay) el.play().catch(() => setPlaying(false))
      } else {
        setBuffering(false)
        el.pause()
        el.removeAttribute('src')
        el.load()
      }
    },
    [],
  )

  const toggle = useCallback(() => {
    const el = audioRef.current
    if (hasAudio && el) {
      if (el.paused) {
        setPlaying(true)
        el.play().catch(() => setPlaying(false))
      } else {
        el.pause()
      }
      return
    }
    setPlaying((p) => !p)
  }, [hasAudio])
  const play = useCallback(
    (project: Project, index = 0) => {
      if (
        nowPlaying?.project.slug === project.slug &&
        nowPlaying.index === index
      ) {
        toggle()
        return
      }
      startTrack(project, index, true)
    },
    [nowPlaying, startTrack, toggle],
  )

  const next = useCallback(() => {
    if (!nowPlaying) return
    if (nowPlaying.index + 1 >= nowPlaying.project.tracks.length) {
      audioRef.current?.pause()
      setPlaying(false)
      setPosition(0)
      if (audioRef.current) audioRef.current.currentTime = 0
      return
    }
    startTrack(nowPlaying.project, nowPlaying.index + 1, true)
  }, [nowPlaying, startTrack])

  const seek = useCallback(
    (seconds: number) => {
      const s = Math.max(0, seconds)
      if (hasAudio && audioRef.current) audioRef.current.currentTime = s
      setPosition(hasAudio ? s : Math.floor(s))
    },
    [hasAudio],
  )

  const prev = useCallback(() => {
    if (!nowPlaying) return
    if (position > 3 || nowPlaying.index === 0) {
      seek(0)
      return
    }
    startTrack(nowPlaying.project, nowPlaying.index - 1, playing)
  }, [nowPlaying, position, playing, seek, startTrack])

  const stop = useCallback(() => {
    const el = audioRef.current
    if (el) {
      el.pause()
      el.removeAttribute('src')
      el.load()
    }
    setPlaying(false)
    setNowPlaying(null)
    setPosition(0)
    setFileDuration(null)
    setBuffering(false)
  }, [])

  // Keep the latest actions available to timers and media keys.
  const actions = useRef({ next, prev, toggle, seek })
  useEffect(() => {
    actions.current = { next, prev, toggle, seek }
  }, [next, prev, toggle, seek])

  // Silent preview clock for tracks without a recording.
  const positionRef = useRef(0)
  useEffect(() => {
    positionRef.current = position
  }, [position])
  useEffect(() => {
    if (!playing || !track || hasAudio) return
    const id = window.setInterval(() => {
      const p = positionRef.current + 1
      if (p >= track.duration) actions.current.next()
      else setPosition(p)
    }, 1000)
    return () => window.clearInterval(id)
  }, [playing, track, hasAudio])

  // Lock-screen and media-key controls.
  useEffect(() => {
    if (!('mediaSession' in navigator)) return
    const session = navigator.mediaSession
    if (!nowPlaying || !track) {
      session.metadata = null
      return
    }
    const cover = nowPlaying.project.cover
    session.metadata = new MediaMetadata({
      title: track.title,
      artist: nowPlaying.project.artist || artist.name,
      album: nowPlaying.project.title,
      artwork: cover
        ? [{ src: cdnImage(cover, 512), sizes: '512x512', type: 'image/webp' }]
        : [],
    })
    const handlers: [MediaSessionAction, MediaSessionActionHandler][] = [
      ['play', () => actions.current.toggle()],
      ['pause', () => actions.current.toggle()],
      ['nexttrack', () => actions.current.next()],
      ['previoustrack', () => actions.current.prev()],
      [
        'seekto',
        (d) => d.seekTime !== undefined && actions.current.seek(d.seekTime),
      ],
    ]
    for (const [action, handler] of handlers) {
      try {
        session.setActionHandler(action, handler)
      } catch {
        // Not every browser supports every action.
      }
    }
  }, [nowPlaying, track, artist.name])

  const value = useMemo<PlayerContextValue>(
    () => ({
      nowPlaying,
      playing,
      position,
      duration,
      buffering,
      hasAudio,
      play,
      toggle,
      next,
      prev,
      seek,
      stop,
      isCurrent: (project, index) =>
        nowPlaying?.project.slug === project.slug &&
        (index === undefined || nowPlaying.index === index),
    }),
    [
      nowPlaying,
      playing,
      position,
      duration,
      buffering,
      hasAudio,
      play,
      toggle,
      next,
      prev,
      seek,
      stop,
    ],
  )

  return (
    <PlayerContext.Provider value={value}>
      {children}
      <audio
        ref={audioRef}
        preload="metadata"
        className="hidden"
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onTimeUpdate={(e) => setPosition(e.currentTarget.currentTime)}
        onLoadedMetadata={(e) => {
          const d = e.currentTarget.duration
          if (Number.isFinite(d)) setFileDuration(d)
        }}
        onWaiting={() => setBuffering(true)}
        onPlaying={() => setBuffering(false)}
        onCanPlay={() => setBuffering(false)}
        onEnded={() => next()}
        onError={(e) => {
          if (!e.currentTarget.getAttribute('src')) return
          setBuffering(false)
          setPlaying(false)
          toast.error('This recording couldn’t be played.', {
            description: 'Try again, or skip to the next track.',
          })
        }}
      />
    </PlayerContext.Provider>
  )
}

export function Equalizer({ className }: { className?: string }) {
  return (
    <span
      aria-hidden
      className={`inline-flex h-3 items-end gap-[2px] ${className ?? ''}`}
    >
      {[0, 0.25, 0.5].map((d) => (
        <span
          key={d}
          className="eq-bar h-full w-[3px] rounded-sm bg-primary"
          style={{ animationDelay: `${d}s` }}
        />
      ))}
    </span>
  )
}

export function PlayerBar() {
  const {
    nowPlaying,
    playing,
    position,
    duration,
    buffering,
    hasAudio,
    toggle,
    next,
    prev,
    seek,
    stop,
  } = usePlayer()
  const [lyricsOpen, setLyricsOpen] = useState(false)
  const showLyrics =
    lyricsOpen &&
    Boolean(nowPlaying?.project.tracks[nowPlaying.index]?.lyrics)

  // Fullscreen lyrics: Escape closes them, and the page behind stays put.
  useEffect(() => {
    if (!showLyrics) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLyricsOpen(false)
    }
    window.addEventListener('keydown', onKey)
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      window.removeEventListener('keydown', onKey)
      document.body.style.overflow = previousOverflow
    }
  }, [showLyrics])

  if (!nowPlaying) return null

  const { project, index } = nowPlaying
  const track = project.tracks[index]
  const pct = duration > 0 ? Math.min(100, (position / duration) * 100) : 0

  return (
    <div
      role="region"
      aria-label="Player"
      className={`fixed inset-x-0 bottom-0 border-t border-border rise ${
        showLyrics
          ? 'top-0 z-50 flex flex-col bg-popover'
          : 'z-40 bg-popover/95 backdrop-blur-md'
      }`}
    >
      <LyricsPanel
        id="player-lyrics"
        open={showLyrics}
        lyrics={track.lyrics}
        resetKey={`${project.slug}-${index}`}
        title={track.title}
        subtitle={`${project.artist} · ${project.title}`}
        onClose={() => setLyricsOpen(false)}
      />
      <div className={`relative shrink-0 ${showLyrics ? 'border-t border-border' : ''}`}>
        <div
          className={`absolute inset-x-0 top-0 h-px bg-primary ${hasAudio ? '' : 'transition-[width] duration-1000 ease-linear motion-reduce:transition-none'}`}
          style={{ width: `${pct}%` }}
        />
        <div className="mx-auto flex max-w-content items-center gap-3 px-4 py-2.5 sm:gap-5 sm:px-6">
          <Link
            to="/projects/$slug"
            params={{ slug: project.slug }}
            className="flex min-w-0 flex-1 items-center gap-3 rounded-sm focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
          >
            <div className="size-11 shrink-0 overflow-hidden rounded-sm">
              <Cover project={project} width={44} />
            </div>
            <div className="min-w-0">
              <p className="flex items-center gap-2 truncate text-sm font-medium">
                {playing && !(hasAudio && buffering) && <Equalizer />}
                <span className="truncate">{track.title}</span>
              </p>
              <p className="truncate font-mono text-[0.7rem] uppercase tracking-wider text-muted-foreground">
                {project.artist} · {project.title}
              </p>
            </div>
          </Link>

          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={prev}
              aria-label="Previous track"
              className="grid size-9 place-items-center rounded-full text-muted-foreground transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
            >
              <SkipBack className="size-4" />
            </button>
            <button
              type="button"
              onClick={toggle}
              aria-label={playing ? 'Pause' : 'Play'}
              className="grid size-10 place-items-center rounded-full bg-foreground text-background transition-transform hover:scale-105 active:scale-95 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none motion-reduce:transition-none"
            >
              {playing ? (
                <Pause className="size-4 fill-current" />
              ) : (
                <Play className="size-4 translate-x-px fill-current" />
              )}
            </button>
            <button
              type="button"
              onClick={next}
              aria-label="Next track"
              className="grid size-9 place-items-center rounded-full text-muted-foreground transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
            >
              <SkipForward className="size-4" />
            </button>
          </div>

          <div className="hidden flex-1 items-center gap-3 md:flex">
            <span className="w-10 text-right font-mono text-xs tabular-nums text-muted-foreground">
              {formatDuration(position)}
            </span>
            <input
              type="range"
              min={0}
              max={Math.max(1, Math.round(duration))}
              step={1}
              value={Math.min(Math.round(position), Math.round(duration))}
              onChange={(e) => seek(Number(e.target.value))}
              aria-label="Seek"
              className="h-1 flex-1 cursor-pointer accent-primary"
            />
            <span className="w-10 font-mono text-xs tabular-nums text-muted-foreground">
              {formatDuration(duration)}
            </span>
          </div>

          <span
            className="hidden font-mono text-[0.6rem] uppercase tracking-widest text-muted-foreground/70 lg:inline"
            aria-live="polite"
          >
            {!hasAudio
              ? 'Silent preview · no recording'
              : buffering && playing
                ? 'Loading…'
                : ''}
          </span>

          {track.lyrics && (
            <button
              type="button"
              onClick={() => setLyricsOpen((o) => !o)}
              aria-label={showLyrics ? 'Hide lyrics' : 'Show lyrics'}
              aria-expanded={showLyrics}
              aria-controls={showLyrics ? 'player-lyrics' : undefined}
              className={`grid size-9 place-items-center rounded-full transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none ${
                showLyrics ? 'text-primary' : 'text-muted-foreground'
              }`}
            >
              <AlignLeft className="size-4" />
            </button>
          )}

          <button
            type="button"
            onClick={stop}
            aria-label="Close player"
            className="grid size-8 place-items-center rounded-full text-muted-foreground transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
          >
            <X className="size-4" />
          </button>
        </div>
      </div>
    </div>
  )
}
