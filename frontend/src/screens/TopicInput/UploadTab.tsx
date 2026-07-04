import { useState, useCallback, useRef } from 'react';
import type { DragEvent } from 'react';

const ACCEPTED_TYPES = ['audio/mpeg', 'audio/mp3', 'audio/wav', 'audio/x-wav', 'audio/mp4', 'audio/m4a', 'audio/x-m4a'];
const ACCEPTED_EXT = ['.mp3', '.wav', '.m4a'];
const MAX_BYTES = 5 * 1024 * 1024; // 5 MB

interface Props {
  onAudioCaptured: (blob: Blob) => void;
}

function validateFile(file: File): string | null {
  const ext = '.' + file.name.split('.').pop()?.toLowerCase();
  const typeOk = ACCEPTED_TYPES.some((t) => file.type === t) || ACCEPTED_EXT.includes(ext);
  if (!typeOk) return `Unsupported format. Please upload an .mp3, .wav, or .m4a file.`;
  if (file.size > MAX_BYTES) return `File is too large (max 5 MB). Your file is ${(file.size / 1024 / 1024).toFixed(1)} MB.`;
  return null;
}

export default function UploadTab({ onAudioCaptured }: Props) {
  const [isDragOver, setIsDragOver] = useState(false);
  const [validationError, setValidationError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFile = useCallback(
    (file: File) => {
      const err = validateFile(file);
      if (err) {
        setValidationError(err);
        return;
      }
      setValidationError(null);
      onAudioCaptured(file);
    },
    [onAudioCaptured]
  );

  function handleDrop(e: DragEvent<HTMLDivElement>) {
    e.preventDefault();
    setIsDragOver(false);
    const file = e.dataTransfer.files[0];
    if (file) handleFile(file);
  }

  function handleDragOver(e: DragEvent<HTMLDivElement>) {
    e.preventDefault();
    setIsDragOver(true);
  }

  function handleDragLeave() {
    setIsDragOver(false);
  }

  function handleInputChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (file) handleFile(file);
    // reset so same file can be re-selected
    e.target.value = '';
  }

  return (
    <div className="flex flex-col gap-4 py-2">
      {/* Drop zone */}
      <div
        onDrop={handleDrop}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        role="button"
        tabIndex={0}
        aria-label="Audio upload drop zone. Drop an .mp3, .wav, or .m4a file here, or press Enter to open file picker."
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') fileInputRef.current?.click();
        }}
        onClick={() => fileInputRef.current?.click()}
        className={[
          'border-2 border-dashed rounded-card px-6 py-10 flex flex-col items-center gap-3 cursor-pointer transition-colors duration-200',
          isDragOver
            ? 'border-brand-primary bg-brand-primary/5'
            : 'border-border-subtle hover:border-brand-primary/60 hover:bg-brand-primary/[0.02]',
        ].join(' ')}
      >
        {/* Upload icon */}
        <svg width="36" height="36" viewBox="0 0 36 36" fill="none" aria-hidden="true">
          <circle cx="18" cy="18" r="17" stroke={isDragOver ? '#2F6F5E' : '#E3E8E3'} strokeWidth="2" />
          <path
            d="M18 24V14M18 14l-4 4M18 14l4 4"
            stroke={isDragOver ? '#2F6F5E' : '#5C6B63'}
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path d="M12 25h12" stroke={isDragOver ? '#2F6F5E' : '#5C6B63'} strokeWidth="1.8" strokeLinecap="round" />
        </svg>

        <div className="text-center">
          <p className="font-body font-medium text-ink-primary text-sm">
            {isDragOver ? 'Drop your audio file here' : 'Drag & drop your audio file'}
          </p>
          <p className="font-body text-xs text-ink-secondary mt-1">
            .mp3, .wav, .m4a — max 5 MB
          </p>
        </div>

        <button
          type="button"
          tabIndex={-1}
          onClick={(e) => {
            e.stopPropagation();
            fileInputRef.current?.click();
          }}
          className="mt-1 px-4 py-2 rounded-card-sm border border-brand-primary text-brand-primary font-body font-medium text-xs hover:bg-brand-primary hover:text-white transition-colors duration-200"
        >
          Browse files
        </button>
      </div>

      {/* Hidden file input */}
      <input
        ref={fileInputRef}
        type="file"
        accept=".mp3,.wav,.m4a,audio/mpeg,audio/wav,audio/mp4,audio/m4a"
        className="sr-only"
        aria-hidden="true"
        onChange={handleInputChange}
      />

      {/* Validation error */}
      {validationError && (
        <div role="alert" className="text-sm text-accent-correction bg-[#fdf5ef] border border-[#e8c9b0] rounded-card-sm px-4 py-3 font-body">
          {validationError}
        </div>
      )}
    </div>
  );
}
