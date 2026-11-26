import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Send, Phone, Mail, MapPin, Clock, CheckCircle, MessageCircle, ArrowRight, CreditCard } from 'lucide-react';
import { LeadsDB, SettingsDB } from '../utils/storage';
import StudentDiscountModal from './StudentDiscountModal';

export default function Contact() {
  const [formData, setFormData] = useState({ name: '', college: '', branch: '', project_domain: '', budget: '', deadline: '', phone: '', message: '' });
  const [submitted, setSubmitted] = useState(false);
  const [showDiscount, setShowDiscount] = useState(false);

  const [locationText, setLocationText] = useState('65-5-259, VUDA Colony, Vizag - 530011');
  const [locationLink, setLocationLink] = useState('https://maps.google.com/?q=VUDA+Colony+Visakhapatnam');
  const [waNumber, setWaNumber] = useState('918897492636');
  const [callNumber, setCallNumber] = useState('+919515192936');

  useEffect(() => {
    SettingsDB.get().then(settings => {
      if (settings?.office_location_text) setLocationText(settings.office_location_text);
      if (settings?.office_location_link) setLocationLink(settings.office_location_link);
      if (settings?.contact_whatsapp_number) setWaNumber(settings.contact_whatsapp_number);
      if (settings?.contact_call_number) setCallNumber(settings.contact_call_number);
    }).catch(() => {});
  }, []);

  useEffect(() => {
    const handleSelect = (e: CustomEvent<string>) => {
      setFormData(prev => ({ ...prev, project_domain: e.detail }));
      
      // Delay slightly to let layout adjust, then scroll smoothly
      setTimeout(() => {
        const contactEl = document.getElementById('contact');
        if (contactEl) {
          contactEl.scrollIntoView({ behavior: 'smooth' });
          // Focus the project domain dropdown to draw user attention
          const selectEl = contactEl.querySelector('select[name="project_domain"]') as HTMLSelectElement | null;
          if (selectEl) selectEl.focus();
        }
      }, 50);
    };
    window.addEventListener('select-service' as any, handleSelect);
    return () => window.removeEventListener('select-service' as any, handleSelect);
  }, []);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    let val = e.target.value;
    if (e.target.name === 'phone') {
      val = val.replace(/\D/g, '').slice(0, 10);
    }
    setFormData({ ...formData, [e.target.name]: val });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await LeadsDB.add(formData as any);
    setSubmitted(true);
    setFormData({ name: '', college: '', branch: '', project_domain: '', budget: '', deadline: '', phone: '', message: '' });
    setTimeout(() => setSubmitted(false), 5000);
  };

  const inputCls = "w-full px-3 sm:px-4 py-3 glass-input rounded-xl text-white text-xs sm:text-sm placeholder-white/25 focus:outline-none";
  const labelCls = "block text-[10px] sm:text-xs text-gold/65 mb-1 sm:mb-1.5 uppercase tracking-wider font-medium";

  return (
    <section id="contact" className="relative section-glow overflow-hidden vintage-pinstripe">
      <div className="container-responsive relative z-10">
        <motion.div initial={{ opacity: 0, y: 16 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.05 }} transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
          className="section-header">
          <span className="section-badge glass-pill-solid text-gold">Get In Touch</span>
          <h2 className="text-section text-white">Let's <span className="text-gradient">build together.</span></h2>
          <p className="section-sub">Reach out online or visit us offline — we're always ready to help.</p>
        </motion.div>

        <div className="grid grid-cols-1 lg:grid-cols-5 gap-5 sm:gap-6 lg:gap-8">
          {/* Form */}
          <motion.div initial={{ opacity: 0, x: -16 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true, amount: 0.05 }} transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
            className="lg:col-span-3">
            <div className="glass-card rounded-2xl p-4 sm:p-6 lg:p-8">
              <h3 className="text-sm sm:text-lg font-bold text-white mb-4 sm:mb-5">📩 Send Your Requirements</h3>
              {submitted && (
                <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}
                  className="mb-4 p-3 sm:p-4 rounded-xl bg-green-500/10 border border-green-500/20 flex items-center gap-2 sm:gap-3">
                  <CheckCircle className="w-4 h-4 sm:w-5 sm:h-5 text-green-400 flex-shrink-0" />
                  <p className="text-green-400 text-xs sm:text-sm">Thank you! We'll get back within 24 hours.</p>
                </motion.div>
              )}
              <form onSubmit={handleSubmit} className="space-y-3 sm:space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
                  <div><label className={labelCls}>Full Name</label><input type="text" name="name" value={formData.name} onChange={handleChange} required placeholder="John Doe" className={inputCls} /></div>
                  <div><label className={labelCls}>Phone / WhatsApp</label><input type="text" inputMode="numeric" pattern="[0-9]{10}" name="phone" value={formData.phone} onChange={handleChange} required placeholder="10-digit number" className={inputCls} /></div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
                  <div><label className={labelCls}>College</label><input type="text" name="college" value={formData.college} onChange={handleChange} required placeholder="Your College" className={inputCls} /></div>
                  <div><label className={labelCls}>Branch</label><input type="text" name="branch" value={formData.branch} onChange={handleChange} required placeholder="CSE, IT, ECE..." className={inputCls} /></div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
                  <div><label className={labelCls}>Project Type</label>
                    <select name="project_domain" value={formData.project_domain} onChange={handleChange} required className={`${inputCls} [&>option]:bg-surface-2`}>
                      <option value="">Select</option><option>Mini Project</option><option>Major Project</option><option>Website</option><option>Research Paper</option><option>Assignment</option><option>IoT Project</option><option>Plagiarism Removal</option><option>Custom</option>
                    </select>
                  </div>
                  <div><label className={labelCls}>Budget</label>
                    <select name="budget" value={formData.budget} onChange={handleChange} required className={`${inputCls} [&>option]:bg-surface-2`}>
                      <option value="">Select</option><option>₹1,500 – ₹3,000</option><option>₹3,000 – ₹5,000</option><option>₹5,000 – ₹10,000</option><option>₹10,000+</option>
                    </select>
                  </div>
                  <div><label className={labelCls}>Deadline</label><input type="text" name="deadline" value={formData.deadline} onChange={handleChange} required placeholder="e.g. 2 weeks" className={inputCls} /></div>
                </div>
                <div><label className={labelCls}>Project Details</label><textarea name="message" value={formData.message} onChange={handleChange} rows={3} required placeholder="Describe your project..." className={`${inputCls} resize-none`} /></div>
                <button type="submit" className="w-full py-3 sm:py-3.5 bg-gradient-to-r from-crimson via-crimson-dark to-gold-dark text-white text-xs sm:text-sm font-semibold rounded-xl btn-glow shine flex items-center justify-center gap-2 active:scale-[0.97] transition-transform">
                  <Send className="w-4 h-4" /> Submit Request
                </button>
              </form>
            </div>
          </motion.div>

          {/* Info */}
          <motion.div initial={{ opacity: 0, x: 16 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true, amount: 0.05 }} transition={{ duration: 0.5, delay: 0.08, ease: [0.22, 1, 0.36, 1] }}
            className="lg:col-span-2 space-y-3 sm:space-y-4">
            <div className="glass-card rounded-2xl p-4 sm:p-5">
              <h3 className="text-xs sm:text-base font-bold text-white mb-3 sm:mb-4">📍 Contact Information</h3>
              <div className="space-y-3">
                {[
                  { icon: <Phone className="w-4 h-4" />, label: 'Call Us Now', value: callNumber, href: `tel:${callNumber}`, color: 'group-hover:text-gold' },
                  { icon: <Mail className="w-4 h-4" />, label: 'Email', value: 'acadomix@gmail.com', href: `https://mail.google.com/mail/?view=cm&fs=1&to=acadomix@gmail.com&su=${encodeURIComponent('Project Collaboration')}&body=${encodeURIComponent("Hi! Acadomix, I'm interested in discussing a project collaboration with you.")}`, target: '_blank', color: 'group-hover:text-crimson' },
                  { icon: <MapPin className="w-4 h-4" />, label: 'Office', value: locationText, href: locationLink, color: 'group-hover:text-gold' },
                  { icon: <Clock className="w-4 h-4" />, label: 'Hours', value: 'Mon - Sat: 9 AM - 9 PM', href: '#', color: 'group-hover:text-crimson' },
                ].map((c, i) => (
                  <a key={i} href={c.href} target={c.href.startsWith('http') ? '_blank' : undefined} rel="noopener noreferrer" className="flex items-start gap-2.5 sm:gap-3 group active:bg-white/5 rounded-lg p-1 -m-1 transition-colors">
                    <div className={`w-8 h-8 sm:w-10 sm:h-10 rounded-lg glass flex items-center justify-center text-white/40 flex-shrink-0 ${c.color} transition-colors`}>{c.icon}</div>
                    <div>
                      <p className="text-[10px] sm:text-[11px] text-white/50 uppercase tracking-wider">{c.label}</p>
                      <p className="text-xs sm:text-sm text-white/80 group-hover:text-white transition-colors">{c.value}</p>
                    </div>
                  </a>
                ))}
              </div>
            </div>

            <a href={`https://wa.me/${waNumber}?text=${encodeURIComponent('Hi! Acadomix, I’m interested in discussing a project collaboration with you.')}`} target="_blank" rel="noopener noreferrer"
              className="glass-card rounded-2xl p-4 sm:p-5 text-center block group hover:ring-1 hover:ring-green-500/30 active:bg-white/5 transition-all">
              <MessageCircle className="w-7 h-7 sm:w-9 sm:h-9 text-green-400 mx-auto mb-1.5 group-hover:scale-110 transition-transform" />
              <p className="text-green-400 text-xs sm:text-sm font-semibold">WhatsApp Us Now</p>
              <p className="text-green-400/40 text-[10px] sm:text-xs mt-0.5">Instant response guaranteed</p>
            </a>

            <a href={`tel:${callNumber}`}
              className="glass-card rounded-2xl p-4 sm:p-5 text-center block group hover:ring-1 hover:ring-blue-500/30 active:bg-white/5 transition-all">
              <Phone className="w-7 h-7 sm:w-9 sm:h-9 text-blue-400 mx-auto mb-1.5 group-hover:scale-110 transition-transform" />
              <p className="text-blue-400 text-xs sm:text-sm font-semibold">Call Us Now</p>
              <p className="text-blue-400/40 text-[10px] sm:text-xs mt-0.5">Talk to our experts</p>
            </a>

            <button
              onClick={() => setShowDiscount(true)}
              className="glass-card rounded-2xl p-4 sm:p-5 text-center animate-border-glow border-gold/20 w-full group hover:border-gold/50 transition-all active:scale-[0.98]"
            >
              <p className="text-xl sm:text-2xl mb-1">🎓</p>
              <p className="text-gold text-xs sm:text-sm font-semibold">Student Discount</p>
              <p className="text-white/65 text-[11px] sm:text-xs mt-1">Show college ID → Get <span className="text-gradient font-bold">10% OFF</span></p>
              <span className="inline-flex items-center gap-1 text-[10px] sm:text-xs text-crimson mt-2 group-hover:text-gold transition-colors">
                Claim Now <ArrowRight className="w-3 h-3" />
              </span>
            </button>
          </motion.div>
        </div>

        {/* Ending Payment Strip — Between Contact and Footer */}
        <motion.div 
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.05 }}
          transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
          className="mt-10 sm:mt-14"
        >
          <div className="p-5 sm:p-7 rounded-2xl sm:rounded-3xl glass-card max-w-2xl mx-auto border border-gold/30 shadow-2xl flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="text-center sm:text-left">
              <p className="text-[11px] sm:text-xs uppercase tracking-widest text-gold font-bold flex items-center justify-center sm:justify-start gap-1.5">
                <CreditCard className="w-3.5 h-3.5 text-gold" /> Ready to finalize your order?
              </p>
              <p className="text-xs sm:text-sm text-white/80 font-medium mt-0.5">
                Pay securely via UPI QR, Google Pay, PhonePe, or Bank Transfer
              </p>
            </div>
            <Link 
              to="/payment"
              className="btn-payment-luxury w-full sm:w-auto px-6 py-3 text-xs sm:text-sm font-bold rounded-full flex items-center justify-center gap-2 whitespace-nowrap"
            >
              <CreditCard className="w-4 h-4 text-gold-light drop-shadow-[0_0_6px_rgba(212,168,83,0.8)]" /> Make Payment <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </motion.div>
      </div>

      <StudentDiscountModal isOpen={showDiscount} onClose={() => setShowDiscount(false)} />
    </section>
  );
}
