import { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { X, ZoomIn } from 'lucide-react';
import useLockBodyScroll from '../hooks/useLockBodyScroll';

interface Props {
  src: string | null;
  alt?: string;
  onClose: () => void;
}

export default function ImageLightbox({ src, alt = 'Image', onClose }: Props) {
  useLockBodyScroll(src !== null);

  // Close on Escape key
  useEffect(() => {
    if (!src) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [src, onClose]);

  if (typeof document === 'undefined') return null;

  return createPortal(
    <AnimatePresence>
      {src && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.35, ease: 'easeOut' }}
          className="fixed inset-0 z-[300] bg-black/95 backdrop-blur-md flex items-center justify-center p-3 sm:p-6"
          onClick={e => { if (e.target === e.currentTarget) onClose(); }}
        >
          {/* Close button */}
          <button
            onClick={onClose}
            className="absolute top-4 right-4 sm:top-6 sm:right-6 w-11 h-11 rounded-full bg-white/10 hover:bg-white/25 border border-white/20 flex items-center justify-center text-white transition-all z-20 shadow-lg active:scale-95"
            aria-label="Close image lightbox"
          >
            <X className="w-5 h-5 text-white" />
          </button>

          {/* Centered Image */}
          <motion.div
            initial={{ scale: 0.92, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.95, opacity: 0 }}
            transition={{ type: 'spring', damping: 28, stiffness: 220, mass: 0.9 }}
            className="relative max-w-full max-h-full flex flex-col items-center justify-center"
            onClick={e => e.stopPropagation()}
          >
            <img
              src={src}
              alt={alt}
              className="max-w-[95vw] max-h-[88vh] object-contain rounded-2xl shadow-2xl shadow-black border border-white/10 no-lightbox select-none"
            />
            {alt && alt !== 'Image' && alt !== 'Zoomed Image' && (
              <p className="mt-3 text-xs sm:text-sm text-white/70 bg-black/60 px-4 py-1.5 rounded-full border border-white/10 max-w-xs sm:max-w-md truncate text-center backdrop-blur-md">
                {alt}
              </p>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  );
}

/** Helper: wrap any img element with a click-to-enlarge behaviour */
export function ClickableImage({
  src, alt = 'Image', className = ''
}: { src: string; alt?: string; className?: string }) {
  return (
    <div
      className="relative group cursor-zoom-in"
      onClick={() => {
        // Dispatch a custom event to open the global lightbox
        window.dispatchEvent(new CustomEvent('open-lightbox', { detail: { src, alt } }));
      }}
    >
      <img src={src} alt={alt} className={className} />
      <div className="absolute inset-0 bg-black/0 group-hover:bg-black/30 transition-all flex items-center justify-center rounded-inherit">
        <ZoomIn className="w-7 h-7 text-white opacity-0 group-hover:opacity-100 transition-opacity drop-shadow-lg" />
      </div>
    </div>
  );
}
