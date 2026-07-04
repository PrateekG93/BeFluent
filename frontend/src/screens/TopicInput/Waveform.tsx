import { useEffect, useRef, useCallback } from 'react';

interface Props {
  analyserNode: AnalyserNode | null;
  isRecording: boolean;
}

/**
 * Draws a live waveform using a canvas element connected to the Web Audio AnalyserNode.
 * Falls back to nothing if AnalyserNode is null.
 */
export default function Waveform({ analyserNode, isRecording }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const rafRef = useRef<number | null>(null);

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas || !analyserNode) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const bufferLength = analyserNode.frequencyBinCount;
    const dataArray = new Uint8Array(bufferLength);
    analyserNode.getByteTimeDomainData(dataArray);

    const { width, height } = canvas;
    ctx.clearRect(0, 0, width, height);

    ctx.lineWidth = 2;
    ctx.strokeStyle = '#2F6F5E';
    ctx.beginPath();

    const sliceWidth = width / bufferLength;
    let x = 0;

    for (let i = 0; i < bufferLength; i++) {
      const v = dataArray[i] / 128.0;
      const y = (v * height) / 2;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
      x += sliceWidth;
    }

    ctx.lineTo(width, height / 2);
    ctx.stroke();

    rafRef.current = requestAnimationFrame(draw);
  }, [analyserNode]);

  useEffect(() => {
    if (isRecording && analyserNode) {
      rafRef.current = requestAnimationFrame(draw);
    } else {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      // Clear canvas when not recording
      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext('2d');
        ctx?.clearRect(0, 0, canvas.width, canvas.height);
      }
    }
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [isRecording, analyserNode, draw]);

  return (
    <canvas
      ref={canvasRef}
      width={280}
      height={56}
      aria-hidden="true"
      className="w-full max-w-[280px] h-14 mx-auto block"
    />
  );
}
