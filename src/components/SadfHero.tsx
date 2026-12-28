import { useCallback, useEffect, useRef, useState, type CSSProperties } from 'react';
import { site } from '../data/site';

const VIDEO_SRC = '/boomerang.mp4';
const PILL_IMAGE_SRC = '/hero-pill.svg';
const FRAME_INTERVAL = 1000 / 30;
const MAX_FRAME_WIDTH = 960;

type VideoFrameMetadata = {
  mediaTime: number;
};

type VideoWithFrameCallbacks = HTMLVideoElement & {
  requestVideoFrameCallback?: (
    callback: (now: number, metadata: VideoFrameMetadata) => void,
  ) => number;
  cancelVideoFrameCallback?: (handle: number) => void;
};

type OrbProps = {
  color: string;
  style: CSSProperties;
};

function Orb({ color, style }: OrbProps) {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute z-10"
      style={{
        borderRadius: '50%',
        background: `radial-gradient(circle, ${color} 0%, transparent 70%)`,
        filter: 'blur(20px)',
        mixBlendMode: 'screen',
        ...style,
      }}
    />
  );
}

function ArrowIcon() {
  return (
    <svg viewBox="0 0 16 16" className="size-3.5" fill="none" aria-hidden="true">
      <path
        d="M3 8h10M9 4l4 4-4 4"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export default function SadfHero() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRefs = useRef<Array<HTMLCanvasElement | null>>([]);
  const [frames, setFrames] = useState<HTMLCanvasElement[]>([]);

  const drawFrame = useCallback((frame: HTMLCanvasElement) => {
    const visibleCanvases = canvasRefs.current.filter((canvas): canvas is HTMLCanvasElement => {
      if (!canvas) return false;
      const rect = canvas.getBoundingClientRect();
      return rect.width > 0 && rect.height > 0;
    });
    const count = visibleCanvases.length;
    if (count === 0 || frame.width === 0 || frame.height === 0) return;

    for (let i = 0; i < count; i += 1) {
      const canvas = visibleCanvases[i];
      const width = canvas.clientWidth;
      const height = canvas.clientHeight;
      if (width === 0 || height === 0) continue;

      if (canvas.width !== width) canvas.width = width;
      if (canvas.height !== height) canvas.height = height;

      const context = canvas.getContext('2d');
      if (!context) continue;

      const combinedWidth = width * count;
      const combinedHeight = height;
      const scale = Math.max(combinedWidth / frame.width, combinedHeight / frame.height);
      const sourceWidth = combinedWidth / scale;
      const sourceHeight = combinedHeight / scale;
      const sourceX = (frame.width - sourceWidth) / 2;
      const sourceY = (frame.height - sourceHeight) / 2;
      const sliceWidth = sourceWidth / count;
      const sliceX = sourceX + sliceWidth * i;

      context.drawImage(frame, sliceX, sourceY, sliceWidth, sourceHeight, 0, 0, width, height);
    }
  }, []);

  useEffect(() => {
    const video = videoRef.current as VideoWithFrameCallbacks | null;
    if (!video) return;

    let cancelled = false;
    let capturing = true;
    let capturedFrames: HTMLCanvasElement[] = [];
    let lastMediaTime = -1;
    let videoFrameCallbackId: number | null = null;
    let captureRafId: number | null = null;
    const supportsVideoFrameCallback = typeof video.requestVideoFrameCallback === 'function';

    const captureFrame = (mediaTime: number) => {
      if (cancelled || !capturing) return;
      if (video.readyState < 2 || video.videoWidth === 0 || video.videoHeight === 0) return;
      if (lastMediaTime >= 0 && Math.abs(mediaTime - lastMediaTime) < 0.0005) return;

      const scale = Math.min(1, MAX_FRAME_WIDTH / video.videoWidth);
      const frameWidth = Math.max(1, Math.round(video.videoWidth * scale));
      const frameHeight = Math.max(1, Math.round(video.videoHeight * scale));
      const frame = document.createElement('canvas');
      frame.width = frameWidth;
      frame.height = frameHeight;

      const context = frame.getContext('2d');
      if (!context) return;

      context.drawImage(
        video,
        0,
        0,
        video.videoWidth,
        video.videoHeight,
        0,
        0,
        frameWidth,
        frameHeight,
      );
      capturedFrames.push(frame);
      lastMediaTime = mediaTime;
      drawFrame(frame);
    };

    const cancelCaptureCallbacks = () => {
      if (
        videoFrameCallbackId !== null &&
        typeof video.cancelVideoFrameCallback === 'function'
      ) {
        video.cancelVideoFrameCallback(videoFrameCallbackId);
      }
      videoFrameCallbackId = null;

      if (captureRafId !== null) cancelAnimationFrame(captureRafId);
      captureRafId = null;
    };

    const scheduleVideoFrameCapture = () => {
      if (cancelled || !capturing || typeof video.requestVideoFrameCallback !== 'function') return;

      videoFrameCallbackId = video.requestVideoFrameCallback((_now, metadata) => {
        videoFrameCallbackId = null;
        if (cancelled || !capturing) return;

        const mediaTime = Number.isFinite(metadata.mediaTime)
          ? metadata.mediaTime
          : video.currentTime;
        captureFrame(mediaTime);
        scheduleVideoFrameCapture();
      });
    };

    const pollFrameCapture = () => {
      if (cancelled || !capturing) return;
      captureFrame(video.currentTime);
      captureRafId = requestAnimationFrame(pollFrameCapture);
    };

    const handleEnded = () => {
      if (cancelled) return;

      if (!supportsVideoFrameCallback || capturedFrames.length === 0) {
        captureFrame(video.currentTime);
      }

      capturing = false;
      cancelCaptureCallbacks();

      const readyFrames = capturedFrames;
      capturedFrames = [];
      if (readyFrames.length > 0) setFrames(readyFrames);
    };

    const retryPlay = () => {
      if (cancelled || !video.paused || video.ended) return;
      void video.play().catch(() => undefined);
    };

    video.addEventListener('ended', handleEnded);
    video.muted = true;
    video.playsInline = true;

    if (supportsVideoFrameCallback) scheduleVideoFrameCapture();
    else pollFrameCapture();

    const playPromise = video.play();
    if (playPromise) {
      void playPromise.catch(() => {
        if (cancelled) return;
        video.addEventListener('canplay', retryPlay, { once: true });
        video.addEventListener('loadeddata', retryPlay, { once: true });
      });
    }

    return () => {
      cancelled = true;
      capturing = false;
      cancelCaptureCallbacks();
      video.removeEventListener('ended', handleEnded);
      video.removeEventListener('canplay', retryPlay);
      video.removeEventListener('loadeddata', retryPlay);
      video.pause();
    };
  }, [drawFrame]);

  useEffect(() => {
    if (frames.length === 0) return;

    let animationFrameId = 0;
    let frameIndex = frames.length - 1;
    let direction = -1;
    let lastRenderTime = 0;

    drawFrame(frames[frameIndex]);

    const render = (time: number) => {
      animationFrameId = requestAnimationFrame(render);

      if (lastRenderTime === 0) {
        lastRenderTime = time;
        return;
      }

      const elapsed = time - lastRenderTime;
      if (elapsed < FRAME_INTERVAL) return;

      lastRenderTime = time - (elapsed % FRAME_INTERVAL);
      drawFrame(frames[frameIndex]);

      if (frames.length > 1) {
        frameIndex += direction;

        if (frameIndex >= frames.length - 1) {
          frameIndex = frames.length - 1;
          direction = -1;
        } else if (frameIndex <= 0) {
          frameIndex = 0;
          direction = 1;
        }
      }
    };

    animationFrameId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(animationFrameId);
  }, [drawFrame, frames]);

  return (
    <section
      aria-labelledby="hero-title"
      className="relative flex h-full min-h-0 w-full flex-col overflow-hidden rounded-[32px] bg-[#030404]"
    >
      <div className="relative z-0 flex min-h-0 flex-1 gap-2 p-2 lg:p-5">
        <div className="relative isolate flex-1 overflow-hidden rounded-[22px]">
          <canvas
            ref={(canvas) => {
              canvasRefs.current[0] = canvas;
            }}
            aria-hidden="true"
            className="absolute inset-0 block h-full w-full"
          />
          <Orb
            color="rgba(255,255,255,0.70)"
            style={{ top: '14%', left: '16%', width: 100, height: 100 }}
          />
        </div>

        <div className="relative isolate hidden flex-1 overflow-hidden rounded-[22px] sm:block">
          <canvas
            ref={(canvas) => {
              canvasRefs.current[1] = canvas;
            }}
            aria-hidden="true"
            className="absolute inset-0 block h-full w-full"
          />
          <div className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center">
            <div
              style={{
                width: '130px',
                height: '225px',
                borderRadius: '999px',
                overflow: 'hidden',
                backgroundColor: '#030404',
                boxShadow: '0 0 0 1.5px rgba(255,255,255,0.10)',
              }}
            >
              <img
                src={PILL_IMAGE_SRC}
                alt="SADF KF-1WING 蓝图海报"
                draggable={false}
                className="h-full w-full object-cover object-center"
              />
            </div>
          </div>
          <Orb
            color="rgba(200,215,255,0.55)"
            style={{
              top: '8%',
              left: '50%',
              transform: 'translateX(-50%)',
              width: 72,
              height: 72,
            }}
          />
        </div>

        <div className="relative isolate hidden flex-1 overflow-hidden rounded-[22px] sm:block">
          <canvas
            ref={(canvas) => {
              canvasRefs.current[2] = canvas;
            }}
            aria-hidden="true"
            className="absolute inset-0 block h-full w-full"
          />
          <Orb
            color="rgba(185,210,235,0.55)"
            style={{ top: '20%', right: '10%', width: 110, height: 110 }}
          />
        </div>
      </div>

      <video
        ref={videoRef}
        src={VIDEO_SRC}
        muted
        playsInline
        preload="auto"
        aria-hidden="true"
        tabIndex={-1}
        style={{
          position: 'absolute',
          width: '1px',
          height: '1px',
          opacity: 0,
          left: '-9999px',
          top: '-9999px',
          pointerEvents: 'none',
        }}
      />

      <div
        aria-hidden="true"
        className="pointer-events-none absolute bottom-0 left-0 right-0 z-10"
        style={{
          height: '260px',
          background:
            'linear-gradient(to top, rgba(3,4,4,0.88) 0%, rgba(3,4,4,0.50) 45%, transparent 100%)',
        }}
      />

      <div className="pointer-events-none absolute inset-x-0 bottom-0 z-20 flex flex-col gap-4 p-6 pb-10 md:flex-row md:items-end md:justify-between md:gap-6 md:p-8 md:pb-14">
        <div className="pointer-events-auto flex max-w-[320px] flex-col items-start">
          <p className="text-[11px] font-medium uppercase tracking-[0.2em] text-white/50">
            SADF · EST. {site.founded} · {site.school}
          </p>
          <p className="mt-3 max-w-[320px] text-sm leading-relaxed text-white/70 md:max-w-[300px]">
            {site.shortDesc}
          </p>
          <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-3">
            <a
              href="/join"
              className="inline-flex items-center gap-2 rounded-full bg-white px-6 py-2.5 text-sm font-semibold text-[#030404] transition-all duration-200 hover:opacity-90 active:scale-95"
            >
              加入我们
              <ArrowIcon />
            </a>
            <a
              href="/aircraft"
              className="inline-flex items-center gap-1.5 text-sm font-medium text-white/65 transition-all duration-200 hover:text-white"
            >
              浏览飞行器
              <ArrowIcon />
            </a>
          </div>
        </div>

        <div className="flex flex-col items-start md:items-end">
          <h1
            id="hero-title"
            className="text-[clamp(44px,13.4vw,52px)] font-semibold leading-[1.0] tracking-[-0.03em] text-white sm:text-[clamp(56px,7.4vw,104px)] md:text-right"
          >
            让它飞起来。
          </h1>
          <p className="mt-2 text-base italic tracking-wide text-white/60 md:text-right">
            再让它飞得更好。
          </p>
        </div>
      </div>
    </section>
  );
}
