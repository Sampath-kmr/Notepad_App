import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
  type TouchEvent as ReactTouchEvent,
} from 'react';
import { RotateCw } from 'lucide-react';

const START_THRESHOLD_PX = 14;
const PULL_TRIGGER_PX = 82;
const MAX_PULL_PX = 116;
const DAMPING = 0.55;
const MIN_REFRESH_MS = 520;

export interface PullToRefreshProps {
  className?: string;
  ariaLabel?: string;
  scrollSelector?: string;
  disabled?: boolean;
  inert?: boolean;
  refreshLabel?: string;
  onRefresh: () => Promise<void> | void;
  children: ReactNode;
}

export function PullToRefresh({
  className = '',
  ariaLabel,
  scrollSelector,
  disabled = false,
  inert,
  refreshLabel = 'Refreshing app',
  onRefresh,
  children,
}: PullToRefreshProps) {
  const hostRef = useRef<HTMLElement | null>(null);
  const dragRef = useRef<{
    active: boolean;
    pulling: boolean;
    source: 'touch' | 'pointer';
    startX: number;
    startY: number;
  }>({
    active: false,
    pulling: false,
    source: 'pointer',
    startX: 0,
    startY: 0,
  });

  const [pullPx, setPullPx] = useState(0);
  const [dragging, setDragging] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const isScrollAtTop = useCallback((): boolean => {
    const host = hostRef.current;
    if (!host) return false;
    if (scrollSelector) {
      const scroller = host.querySelector<HTMLElement>(scrollSelector);
      if (scroller) return scroller.scrollTop <= 0;
    }
    return host.scrollTop <= 0;
  }, [scrollSelector]);

  const beginDrag = (
    clientX: number,
    clientY: number,
    source: 'touch' | 'pointer',
    target: EventTarget | null,
  ) => {
    if (disabled || refreshing || !isScrollAtTop()) return;
    if (target instanceof Element && target.closest('input, textarea, select, [role="slider"]')) {
      return;
    }
    dragRef.current = {
      active: true,
      pulling: false,
      source,
      startX: clientX,
      startY: clientY,
    };
  };

  const moveDrag = (clientX: number, clientY: number, source: 'touch' | 'pointer'): boolean => {
    const drag = dragRef.current;
    if (!drag.active || drag.source !== source || refreshing || disabled) return false;
    if (!isScrollAtTop()) {
      drag.active = false;
      drag.pulling = false;
      setDragging(false);
      setPullPx(0);
      return false;
    }

    const dx = clientX - drag.startX;
    const dy = clientY - drag.startY;

    if (!drag.pulling) {
      if (dy < -6 || (Math.abs(dx) > 16 && Math.abs(dx) > dy)) {
        drag.active = false;
        return false;
      }
      if (dy < START_THRESHOLD_PX) return false;
      drag.pulling = true;
      setDragging(true);
    }

    const pulled = Math.max(0, Math.min(MAX_PULL_PX, (dy - START_THRESHOLD_PX) * DAMPING));
    setPullPx(pulled);
    return pulled > 0;
  };

  const finishDrag = useCallback(
    async (source: 'touch' | 'pointer') => {
      const drag = dragRef.current;
      if (!drag.active || drag.source !== source) return;
      const wasPulling = drag.pulling;
      drag.active = false;
      drag.pulling = false;
      setDragging(false);

      if (!wasPulling) return;

      if (pullPx >= PULL_TRIGGER_PX && !refreshing && !disabled) {
        setRefreshing(true);
        setPullPx(58);
        const startTime = Date.now();
        try {
          await onRefresh();
        } finally {
          const elapsed = Date.now() - startTime;
          if (elapsed < MIN_REFRESH_MS) {
            await new Promise((resolve) => window.setTimeout(resolve, MIN_REFRESH_MS - elapsed));
          }
          if (mountedRef.current) {
            setRefreshing(false);
            setPullPx(0);
          }
        }
      } else {
        setPullPx(0);
      }
    },
    [disabled, onRefresh, pullPx, refreshing],
  );

  const handleTouchStart = (e: ReactTouchEvent<HTMLElement>) => {
    if (e.touches.length !== 1) return;
    beginDrag(e.touches[0].clientX, e.touches[0].clientY, 'touch', e.target);
  };

  const handleTouchMove = (e: ReactTouchEvent<HTMLElement>) => {
    if (e.touches.length !== 1) return;
    const isPulling = moveDrag(e.touches[0].clientX, e.touches[0].clientY, 'touch');
    if (isPulling && e.cancelable) {
      e.preventDefault();
    }
  };

  const handlePointerDown = (e: ReactPointerEvent<HTMLElement>) => {
    if (e.pointerType === 'touch' || e.button !== 0) return;
    beginDrag(e.clientX, e.clientY, 'pointer', e.target);
  };

  const handlePointerMove = (e: ReactPointerEvent<HTMLElement>) => {
    if (e.pointerType === 'touch') return;
    moveDrag(e.clientX, e.clientY, 'pointer');
  };

  const isArmed = pullPx >= PULL_TRIGGER_PX;
  const progress = Math.min(1, pullPx / PULL_TRIGGER_PX);
  const showIndicator = pullPx > 2 || refreshing;
  const yOffset = refreshing ? 56 : Math.round(-48 + pullPx * 1.05);
  const scale = refreshing ? 1 : 0.72 + progress * 0.28 + (isArmed ? 0.06 : 0);

  return (
    <section
      ref={hostRef}
      className={`ptr-host ${className}`.trim()}
      aria-label={ariaLabel}
      inert={inert}
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={() => void finishDrag('touch')}
      onTouchCancel={() => void finishDrag('touch')}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={() => void finishDrag('pointer')}
      onPointerCancel={() => void finishDrag('pointer')}
    >
      {showIndicator && (
        <div
          className={`ptr-floating-wrap ${dragging ? 'dragging' : ''} ${isArmed ? 'armed' : ''} ${refreshing ? 'refreshing' : ''}`}
          style={
            {
              transform: `translate3d(-50%, ${yOffset}px, 0) scale(${scale.toFixed(3)})`,
              opacity: refreshing ? 1 : Math.min(1, progress * 1.35),
            } as CSSProperties
          }
          role="status"
          aria-live="polite"
          aria-label={
            refreshing ? refreshLabel : isArmed ? 'Release to refresh' : 'Pull to refresh'
          }
        >
          <div className="ptr-circle">
            <RotateCw
              size={20}
              strokeWidth={2.4}
              className={`ptr-arrow-icon ${refreshing ? 'spinning' : ''}`}
              style={
                refreshing
                  ? undefined
                  : { transform: `rotate(${Math.round(progress * 280)}deg)` }
              }
              aria-hidden="true"
            />
          </div>
        </div>
      )}

      {children}
    </section>
  );
}
