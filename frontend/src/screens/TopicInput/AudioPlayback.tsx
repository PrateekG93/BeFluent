import { useEffect, useRef, useState } from 'react';

interface Props {
  blob: Blob;
}

/**
 * Lightweight audio playback control: play/pause button + scrub bar.
 * Uses a native <audio> element under the hood.
 */
export default function AudioPlayback({ blob }: Props) {
  const audioRef = useRef<HTMLAudioElement>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [objectUrl, setObjectUrl] = useState<string | null>(null);

  useEffect(() => {
    const url = URL.createObjectURL(blob);
    setObjectUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [blob]);

  function formatTime(secs: number) {
    const m = Math.floor(secs / 60);
    const s = Math.floor(secs % 60);
    return `${m}:${s.toString().padStart(2, '0')}`;
  }

  function handlePlayPause() {
    const audio = audioRef.current;
    if (!audio) return;
    if (isPlaying) audio.pause();
    else audio.play();
  }

  function handleScrub(e: React.ChangeEvent<HTMLInputElement>) {
    const audio = audioRef.current;
    if (!audio) return;
    audio.currentTime = Number(e.target.value);
    setCurrentTime(Number(e.target.value));
  }

  return (
    <div className="bg-canvas border border-border-subtle rounded-card-sm p-4">
      {objectUrl && (
        <audio
          ref={audioRef}
          src={objectUrl}
          onTimeUpdate={() => setCurrentTime(audioRef.current?.currentTime ?? 0)}
          onDurationChange={() => setDuration(audioRef.current?.duration ?? 0)}
          onPlay={() => setIsPlaying(true)}
          onPause={() => setIsPlaying(false)}
          onEnded={() => setIsPlaying(false)}
        />
      )}

      <div className="flex items-center gap-4">
        {/* Play / Pause */}
        <button
          onClick={handlePlayPause}
          aria-label={isPlaying ? 'Pause playback' : 'Play recording'}
          className="w-10 h-10 rounded-full bg-brand-primary hover:bg-brand-hover text-white flex items-center justify-center flex-shrink-0 transition-colors duration-200"
        >
          {isPlaying ? (
            <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor">
              <rect x="3" y="2" width="4" height="12" rx="1" />
              <rect x="9" y="2" width="4" height="12" rx="1" />
            </svg>
          ) : (
            <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor">
              <path d="M4 2.5l10 5.5-10 5.5V2.5z" />
            </svg>
          )}
        </button>

        {/* Scrub bar + time */}
        <div className="flex-1 flex flex-col gap-1">
          <input
            type="range"
            min={0}
            max={duration || 0}
            step={0.1}
            value={currentTime}
            onChange={handleScrub}
            aria-label="Audio scrubber"
            className="w-full accent-brand-primary"
          />
          <div className="flex justify-between">
            <span className="font-mono text-xs text-ink-secondary">{formatTime(currentTime)}</span>
            <span className="font-mono text-xs text-ink-secondary">{formatTime(duration)}</span>
          </div>
        </div>
      </div>

      <p className="text-xs text-ink-secondary font-body mt-2">
        {blob instanceof File ? blob.name : 'Recorded audio'} — review before submitting
      </p>
    </div>
  );
}
