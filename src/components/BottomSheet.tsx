import { useEffect, type ReactNode } from 'react';
import { motion, type PanInfo } from 'motion/react';
import { X } from 'lucide-react';
import { triggerHaptic } from '../lib/nativeDevice';

interface BottomSheetProps {
  open?: boolean;
  title?: string;
  subtitle?: string;
  ariaLabel: string;
  onClose: () => void;
  children: ReactNode;
  headerRight?: ReactNode;
  footer?: ReactNode;
  maxHeightClass?: string;
  maxWidthClass?: string;
}

/**
 * Native mobile swipe-to-dismiss Bottom Sheet drawer.
 * Replaces desktop web popups with touch-first drag-down gesture, grab handle, and safe-area padding.
 */
export function BottomSheet({
  open = true,
  title,
  subtitle,
  ariaLabel,
  onClose,
  children,
  headerRight,
  footer,
}: BottomSheetProps) {
  useEffect(() => {
    if (!open) return;
    triggerHaptic('light');
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open, onClose]);

  if (!open) return null;

  function handleDragEnd(_event: MouseEvent | TouchEvent | PointerEvent, info: PanInfo) {
    if (info.offset.y > 110 || info.velocity.y > 520) {
      triggerHaptic('light');
      onClose();
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={ariaLabel}
      className="fixed top-0 bottom-[calc(50px+max(env(safe-area-inset-bottom),24px))] left-1/2 -translate-x-1/2 w-full max-w-md z-[35] flex items-end justify-center overflow-hidden"
    >
      {/* Backdrop */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.2 }}
        onClick={onClose}
        className="absolute inset-0 bg-black/78 backdrop-blur-sm"
      />

      {/* Draggable Native Sheet Container */}
      <motion.div
        initial={{ y: '100%' }}
        animate={{ y: 0 }}
        exit={{ y: '100%' }}
        transition={{ type: 'spring', damping: 30, stiffness: 340 }}
        drag="y"
        dragConstraints={{ top: 0 }}
        dragElastic={{ top: 0.04, bottom: 0.24 }}
        onDragEnd={handleDragEnd}
        className={`relative z-10 w-full max-w-md max-h-[82dvh] rounded-t-[26px] bg-[#141619] border-t border-x border-white/14 shadow-2xl flex flex-col overflow-hidden`}
      >
        {/* Swipe Grab Handle */}
        <div className="pt-2.5 pb-1.5 flex justify-center shrink-0 cursor-grab active:cursor-grabbing">
          <div className="w-11 h-1.5 rounded-full bg-white/25" aria-hidden="true" />
        </div>

        {/* Optional Sheet Header */}
        {(title || headerRight) && (
          <div className="px-5 pt-1 pb-3.5 border-b border-white/8 flex items-start justify-between gap-3 shrink-0">
            <div className="min-w-0">
              {title && (
                <h2 className="font-display text-lg font-bold text-white leading-tight truncate">
                  {title}
                </h2>
              )}
              {subtitle && <p className="text-xs text-zinc-400 mt-0.5 truncate">{subtitle}</p>}
            </div>
            <div className="flex items-center gap-2 shrink-0">
              {headerRight}
              <button
                type="button"
                onClick={onClose}
                aria-label="Kapat"
                className="w-9 h-9 rounded-full bg-white/8 hover:bg-white/14 flex items-center justify-center text-zinc-300 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* Scrollable Sheet Body */}
        <div
          className={`flex-1 min-h-0 overflow-y-auto overscroll-contain ${
            footer ? '' : 'pb-[max(env(safe-area-inset-bottom),24px)]'
          }`}
          onPointerDown={(e) => e.stopPropagation()}
        >
          {children}
        </div>

        {/* Optional Fixed Footer */}
        {footer && (
          <div className="px-5 pt-3.5 pb-[max(env(safe-area-inset-bottom),24px)] border-t border-white/8 bg-[#101216] shrink-0">
            {footer}
          </div>
        )}
      </motion.div>
    </div>
  );
}
