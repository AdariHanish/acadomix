import { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Upload, Send, GraduationCap } from 'lucide-react';
import { compressImage } from '../utils/image';
import { AssetsDB, getCachedData } from '../utils/storage';
import { SiteSettings } from '../types';
import useLockBodyScroll from '../hooks/useLockBodyScroll';

interface Props {
  isOpen: boolean;
  onClose: () => void;
}

export default function StudentDiscountModal({ isOpen, onClose }: Props) {
  const [idCard, setIdCard] = useState<string | null>(null);
  const [idCardName, setIdCardName] = useState('');
  const [studentName, setStudentName] = useState('');
  const [sending, setSending] = useState(false);

  useLockBodyScroll(isOpen);

  // Close on Escape key
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const compressed = await compressImage(file, 0.45); // Compress to ~400KB max for faster database save
    setIdCard(compressed);
    setIdCardName(file.name);
  };

  const handleClaim = async () => {
    if (!studentName.trim()) {
      alert('Please enter your name first!');
      return;
    }
    if (!idCard) {
      alert('Please upload your college ID card first!');
      return;
    }
    setSending(true);

    try {
      // 1. Generate a unique asset name for this student's ID card (including their name)
      const sanitizedName = studentName.replace(/[^a-zA-Z0-9 ]/g, '').trim();
      const uniqueAssetName = `studentid_${sanitizedName}_${Date.now()}`;
      
      // 2. Parse the MIME type
      const mimeMatch = idCard.match(/^data:(image\/[a-zA-Z+.-]+);base64,/);
      const mimeType = mimeMatch ? mimeMatch[1] : 'image/png';
      
      // 3. Upload the asset to database (no local download)
      await AssetsDB.set(uniqueAssetName, idCard, mimeType);
      
      // 4. Generate the direct hosted link for the admin to view
      const publicUrl = `${window.location.origin}/api/assets?asset_name=${uniqueAssetName}&raw=true`;

      // 5. Build WhatsApp message with EXACT user-requested text
      const msg = encodeURIComponent(
        `Hi Acadomix! I want to claim the 10% Student Discount. I am sending my college ID card for verification below. Please apply the discount on my next project!\n\n` +
        `👤 Name: ${studentName}\n` +
        `📎 College ID Card: ${publicUrl}`
      );
      const waNumber = getCachedData<SiteSettings>('/settings')?.contact_whatsapp_number || '918897492636';
      const waUrl = `https://wa.me/${waNumber}?text=${msg}`;
      
      // Open WhatsApp — no file downloads, just the hosted link
      window.open(waUrl, '_blank');
      
      setSending(false);
      onClose();
    } catch (err: any) {
      console.error('Failed to upload/link discount ID:', err);
      alert('Failed to connect to gateway. Please check your network and try again.');
      setSending(false);
    }
  };

  if (typeof document === 'undefined') return null;

  return createPortal(
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.35, ease: 'easeOut' }}
          className="fixed inset-0 z-[200] bg-black/85 backdrop-blur-md flex items-center justify-center p-3 sm:p-4 overflow-y-auto"
          onClick={e => { if (e.target === e.currentTarget) onClose(); }}
        >
          <motion.div
            initial={{ scale: 0.94, opacity: 0, y: 20 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.96, opacity: 0, y: 12 }}
            transition={{ type: 'spring', damping: 28, stiffness: 220, mass: 0.9 }}
            className="w-full max-w-md max-h-[92vh] flex flex-col glass-card rounded-[28px] sm:rounded-[32px] border border-gold/30 shadow-[0_0_80px_rgba(212,168,83,0.15)] relative overflow-hidden my-auto"
          >
            {/* Ambient glows */}
            <div className="absolute -top-20 -right-20 w-48 h-48 bg-gold/10 rounded-full blur-3xl pointer-events-none" />
            <div className="absolute -bottom-20 -left-20 w-48 h-48 bg-crimson/10 rounded-full blur-3xl pointer-events-none" />

            {/* Close Button */}
            <button
              onClick={onClose}
              className="absolute top-4 right-4 sm:top-5 sm:right-5 w-8 h-8 rounded-full bg-white/10 flex items-center justify-center hover:bg-white/20 transition-colors z-20"
              aria-label="Close"
            >
              <X className="w-4 h-4 text-white" />
            </button>

            {/* Scrollable Container */}
            <div className="overflow-y-auto custom-scrollbar p-5 sm:p-7 relative z-10 space-y-4">
              <div className="text-center mb-5">
                <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl bg-gradient-to-br from-gold-dark to-gold flex items-center justify-center mx-auto mb-3 sm:mb-4 shadow-lg shadow-gold/20">
                  <GraduationCap className="w-7 h-7 sm:w-8 sm:h-8 text-black" />
                </div>
                <h3 className="text-xl sm:text-2xl font-black text-white mb-1.5 sm:mb-2">Claim 10% OFF 🎓</h3>
                <p className="text-white/50 text-xs sm:text-sm leading-relaxed">
                  Upload your college ID card and we'll apply the<br/>
                  <span className="text-gold font-semibold">exclusive student discount</span> on your project.
                </p>
              </div>

              {/* Name Input */}
              <label className="block">
                <span className="block text-xs text-white/40 uppercase tracking-wider mb-1.5 font-medium">Full Name</span>
                <input
                  type="text"
                  value={studentName}
                  onChange={(e) => setStudentName(e.target.value)}
                  placeholder="Enter your full name"
                  className="w-full bg-black/40 border border-white/15 rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-gold/60 transition-colors placeholder:text-white/25"
                />
              </label>

              {/* ID Card Upload */}
              <label className="block">
                <span className="block text-xs text-white/40 uppercase tracking-wider mb-1.5 font-medium">Upload College ID Card</span>
                {idCard ? (
                  <div className="relative rounded-2xl overflow-hidden border border-gold/30 bg-black/40">
                    <img src={idCard} alt="ID Card" className="w-full max-h-44 sm:max-h-48 object-contain no-lightbox" />
                    <div className="absolute bottom-0 inset-x-0 bg-gradient-to-t from-black/80 py-2 px-3">
                      <p className="text-xs text-white/70 truncate">{idCardName}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => { setIdCard(null); setIdCardName(''); }}
                      className="absolute top-2 right-2 w-7 h-7 rounded-full bg-black/80 text-white/80 flex items-center justify-center text-xs hover:text-white hover:bg-crimson transition-all"
                    >✕</button>
                  </div>
                ) : (
                  <div className="relative border-2 border-dashed border-white/15 hover:border-gold/50 rounded-2xl p-5 sm:p-6 text-center transition-colors cursor-pointer group bg-black/20">
                    <input type="file" accept="image/*" onChange={handleFile} className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10" />
                    <Upload className="w-7 h-7 sm:w-8 sm:h-8 text-white/30 group-hover:text-gold/60 mx-auto mb-2 transition-colors" />
                    <p className="text-xs sm:text-sm text-white/40 group-hover:text-white/70 transition-colors">Click to upload or drag & drop</p>
                    <p className="text-[10px] sm:text-xs text-white/20 mt-1">JPG, PNG, WEBP supported</p>
                  </div>
                )}
              </label>

              <div className="p-3 rounded-xl bg-gold/5 border border-gold/15 text-xs text-gold/70 flex gap-2">
                <span className="flex-shrink-0">🎓</span>
                <span className="leading-relaxed">Clicking "Claim Discount" uploads your ID card securely and opens WhatsApp with a pre-filled hosted verification link. No downloads required!</span>
              </div>

              <button
                onClick={handleClaim}
                disabled={sending || !idCard}
                className="w-full py-3.5 bg-gradient-to-r from-gold-dark via-gold to-gold-light text-black font-bold rounded-xl flex items-center justify-center gap-2 disabled:opacity-40 disabled:cursor-not-allowed hover:shadow-lg hover:shadow-gold/20 active:scale-[0.98] transition-all text-sm"
              >
                <Send className="w-4 h-4" />
                {sending ? 'Opening WhatsApp...' : 'Claim Discount on WhatsApp'}
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  );
}
