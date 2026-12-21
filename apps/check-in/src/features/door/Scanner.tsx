import { useCallback, useEffect, useRef } from 'react';
import Webcam from 'react-webcam';
import { BarcodeDetector } from 'barcode-detector/pure';

// Phone browsers implement both, but lib.dom.d.ts doesn't know them yet.
declare global {
  interface MediaTrackConstraintSet {
    focusMode?: 'none' | 'manual' | 'single-shot' | 'continuous';
    torch?: boolean;
  }
  interface MediaTrackCapabilities {
    torch?: boolean;
  }
}

export type CameraFailure = 'denied' | 'nocamera' | 'busy' | 'unsupported';

function classify(error: string | DOMException): CameraFailure {
  const name = typeof error === 'string' ? error : error.name;
  if (/NotAllowed|PermissionDenied|Security/i.test(name)) return 'denied';
  if (/NotReadable|TrackStart|Abort/i.test(name)) return 'busy';
  return 'nocamera';
}

/**
 * The Zite barcode recipe, tuned for tickets: QR only, detection straight off
 * the <video> in a requestAnimationFrame loop, and a code must repeat on two
 * frames in a row before it counts. The loop is mounted once and reads props
 * through refs, so parent re-renders never restart it. While `paused`, frames
 * are skipped and the confirmation count resets.
 */
export function Scanner({
  paused,
  onScan,
  onLive,
  onFailure,
  className,
}: {
  paused: boolean;
  onScan: (value: string) => void;
  onLive: (track: MediaStreamTrack | null) => void;
  onFailure: (reason: CameraFailure) => void;
  className?: string;
}) {
  const webcamRef = useRef<Webcam>(null);
  const detectorRef = useRef<BarcodeDetector>(undefined);
  const pausedRef = useRef(paused);
  const onScanRef = useRef(onScan);
  const onFailureRef = useRef(onFailure);
  useEffect(() => {
    pausedRef.current = paused;
    onScanRef.current = onScan;
    onFailureRef.current = onFailure;
  });

  useEffect(() => {
    BarcodeDetector.getSupportedFormats()
      .then(supported => {
        if (!supported.includes('qr_code')) return onFailureRef.current('unsupported');
        detectorRef.current = new BarcodeDetector({ formats: ['qr_code'] });
      })
      .catch(() => onFailureRef.current('unsupported'));
  }, []);

  const handleUserMedia = useCallback(
    (stream: MediaStream) => {
      const track = stream.getVideoTracks()[0] ?? null;
      track?.applyConstraints({ advanced: [{ focusMode: 'continuous' }] }).catch(() => {});
      onLive(track);
    },
    [onLive],
  );

  useEffect(() => {
    let stopped = false;
    let busy = false;
    let lastValue: string | undefined;
    let matchCount = 0;
    let rafId = 0;

    const tick = async () => {
      const video = webcamRef.current?.video;
      if (pausedRef.current) {
        lastValue = undefined;
        matchCount = 0;
      } else if (video && detectorRef.current && !busy && video.readyState >= 2 && video.videoWidth > 0) {
        busy = true;
        try {
          const [hit] = await detectorRef.current.detect(video);
          if (stopped) return;
          if (hit?.rawValue) {
            matchCount = hit.rawValue === lastValue ? matchCount + 1 : 1;
            lastValue = hit.rawValue;
            if (matchCount >= 2 && !pausedRef.current) {
              matchCount = 0;
              lastValue = undefined;
              onScanRef.current(hit.rawValue);
            }
          } else {
            lastValue = undefined;
            matchCount = 0;
          }
        } catch {
          // A frame that isn't ready yet; try again on the next one.
        } finally {
          busy = false;
        }
      }
      if (!stopped) rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => {
      stopped = true;
      cancelAnimationFrame(rafId);
    };
  }, []);

  return (
    <Webcam
      ref={webcamRef}
      audio={false}
      muted
      playsInline
      onUserMedia={handleUserMedia}
      onUserMediaError={e => onFailureRef.current(classify(e))}
      videoConstraints={{ facingMode: { ideal: 'environment' }, width: { ideal: 1920 }, height: { ideal: 1080 } }}
      className={className}
    />
  );
}
