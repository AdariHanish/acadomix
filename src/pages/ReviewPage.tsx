import { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Star, Send, ArrowLeft, CheckCircle, Calendar, GraduationCap, Briefcase, Quote, Shield, X, Users, CreditCard, ArrowRight, ArrowUp } from 'lucide-react';
import { ReviewsDB, AssetsDB, SettingsDB, getCachedData } from '../utils/storage';
import { Review, SiteSettings } from '../types';

import AppleLoader from '../components/AppleLoader';
import WhatsAppButton from '../components/WhatsAppButton';
import DateInput from '../components/DateInput';
import useLockBodyScroll from '../hooks/useLockBodyScroll';

// Fractional star rating (Amazon/Flipkart style)
function FractionalStars({ rating, size = 'md' }: { rating: number; size?: 'sm' | 'md' | 'lg' }) {
  const sizeClass = size === 'sm' ? 'w-3 h-3' : size === 'lg' ? 'w-6 h-6' : 'w-4 h-4';
  return (
    <div className="flex gap-0.5">
      {[1, 2, 3, 4, 5].map(s => {
        const fill = Math.min(1, Math.max(0, rating - (s - 1)));
        return (
          <span key={s} className="relative inline-block">
            {/* Background (empty) star */}
            <Star className={`${sizeClass} text-white/15`} />
            {/* Foreground (filled) star clipped to fill% */}
            <span
              className="absolute inset-0 overflow-hidden"
              style={{ width: `${fill * 100}%` }}
            >
              <Star className={`${sizeClass} fill-gold text-gold`} />
            </span>
          </span>
        );
      })}
    </div>
  );
}

const getTodayFormatted = () => {
  const now = new Date();
  const d = String(now.getDate()).padStart(2, '0');
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const y = now.getFullYear();
  return `${d}/${m}/${y}`;
};

const projectTypes = [
  'Mini Project', 'Major Project', 'Website Development', 'Mobile App',
  'Research Paper', 'Assignment', 'IoT Project', 'Custom Project', 'Plagiarism Removal', 'Other',
];

export default function ReviewPage() {
  const cachedReviews = getCachedData<Review[]>('/reviews');
  const initialCount = cachedReviews ? cachedReviews.reduce((total, r) => {
    const teamCount = r.team_members
      ? r.team_members.split(',').filter((m: string) => m.trim()).length
      : 0;
    return total + 1 + teamCount;
  }, 0) : 0;

  const [reviews, setReviews] = useState<Review[]>(cachedReviews || []);
  const [totalStudents, setTotalStudents] = useState(initialCount);
  const [loading, setLoading] = useState(!cachedReviews || cachedReviews.length === 0);
  const [showForm, setShowForm] = useState(false);
  const [selectedReview, setSelectedReview] = useState<Review | null>(null);
  const [logoSrc, setLogoSrc] = useState(() => {
    try {
      return localStorage.getItem('acadomix_cached_logo') || '/images/logo.png';
    } catch {
      return '/images/logo.png';
    }
  });
  const [submitted, setSubmitted] = useState(false);
  const [rating, setRating] = useState(5);
  const [hoverRating, setHoverRating] = useState(0);
  const [tagline, setTagline] = useState(() => {
    const cached = getCachedData<SiteSettings>('/settings');
    return cached?.company_tagline || 'Coding Your Ideas';
  });
  const [sortOrder, setSortOrder] = useState<'newest' | 'oldest'>('newest');
  const [searchTerm, setSearchTerm] = useState('');
  
  const [reviewType, setReviewType] = useState<'individual' | 'team'>('individual');
  const [memberCount, setMemberCount] = useState(2);
  const [teamMembers, setTeamMembers] = useState<string[]>(['', '', '', '', '']);
  const [teamLeadIndex, setTeamLeadIndex] = useState(0);

  const [formData, setFormData] = useState({
    student_name: '', phone: '', college_name: '', year_of_study: '', project_name: '',
    project_type: '', experience: '', pricing_review: '', date: getTodayFormatted(),
  });

  useLockBodyScroll(selectedReview !== null);

  // Close modal on Escape key
  useEffect(() => {
    if (!selectedReview) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSelectedReview(null);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [selectedReview]);

  const [showGoToTop, setShowGoToTop] = useState(false);

  // Scroll to top when page mounts (navigating from another page)
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, []);

  // Show / hide Go to Top button on scroll
  useEffect(() => {
    const handleScroll = () => {
      setShowGoToTop(window.scrollY > 300);
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      try {
        const [data, logo, settings] = await Promise.allSettled([
          ReviewsDB.getApproved(),
          AssetsDB.get('logo'),
          SettingsDB.get(),
        ]);

        if (cancelled) return;

        if (data.status === 'fulfilled' && Array.isArray(data.value)) {
          setReviews(data.value);
          const count = data.value.reduce((total, r) => {
            const teamCount = r.team_members
              ? r.team_members.split(',').filter((m: string) => m.trim()).length
              : 0;
            return total + 1 + teamCount;
          }, 0);
          setTotalStudents(count);
        }

        if (logo.status === 'fulfilled' && logo.value?.data) {
          setLogoSrc(logo.value.data);
          try { localStorage.setItem('acadomix_cached_logo', logo.value.data); } catch {}
        }

        if (settings.status === 'fulfilled' && settings.value?.company_tagline) {
          setTagline(settings.value.company_tagline);
        }

        setLoading(false);
      } catch {
        if (cancelled) return;
        setLoading(false);
      }
    };

    load();
    return () => { cancelled = true; };
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    let submitName = formData.student_name;
    let submitTeamMembers = '';

    if (reviewType === 'team') {
      submitName = teamMembers[teamLeadIndex] || 'Team Lead';
      submitTeamMembers = teamMembers.slice(0, memberCount).filter((m, i) => i !== teamLeadIndex && m.trim()).join(', ');
    }

    // Convert DD/MM/YYYY to YYYY-MM-DD for database persistence
    let dbDate = formData.date;
    const parts = formData.date.split('/');
    if (parts.length === 3 && parts[2].length === 4) {
      dbDate = `${parts[2]}-${parts[1]}-${parts[0]}`;
    }

    const finalData = {
      ...formData,
      student_name: submitName,
      rating,
      date: dbDate,
      team_members: submitTeamMembers
    };
    
    await ReviewsDB.add(finalData as any);
    setSubmitted(true);
    setShowForm(false);
    setFormData({ student_name: '', phone: '', college_name: '', year_of_study: '', project_name: '', project_type: '', experience: '', pricing_review: '', date: getTodayFormatted() });
    setRating(5);
    setTeamMembers(['', '', '', '', '']);
    setTeamLeadIndex(0);
  };

  const avg = reviews.length > 0 ? (reviews.reduce((s, r) => s + r.rating, 0) / reviews.length).toFixed(1) : '5.0';
  const inputCls = "w-full px-4 py-3 sm:py-3.5 glass-input rounded-xl text-white text-sm sm:text-base placeholder-white/25 focus:outline-none focus:border-crimson/30 transition-all";
  const labelCls = "block text-[10px] sm:text-xs text-white/30 mb-1.5 uppercase tracking-wider font-medium";

  // Robust date parser — handles YYYY-MM-DD, DD/MM/YYYY, and fallbacks
  const parseDate = (dateStr: string) => {
    if (!dateStr) return 0;
    // YYYY-MM-DD
    if (/^\d{4}-\d{2}-\d{2}/.test(dateStr)) return new Date(dateStr).getTime();
    // DD/MM/YYYY
    const parts = dateStr.split('/');
    if (parts.length === 3) return new Date(`${parts[2]}-${parts[1]}-${parts[0]}`).getTime();
    return new Date(dateStr).getTime();
  };

  const filteredReviews = reviews.filter(r => {
    if (!searchTerm) return true;
    const lowerTerm = searchTerm.toLowerCase();
    return (
      r.project_name.toLowerCase().includes(lowerTerm) ||
      r.student_name.toLowerCase().includes(lowerTerm) ||
      (r.team_members && r.team_members.toLowerCase().includes(lowerTerm))
    );
  });

  const sortedReviews = [...filteredReviews].sort((a, b) => {
    return sortOrder === 'newest'
      ? parseDate(b.date) - parseDate(a.date)
      : parseDate(a.date) - parseDate(b.date);
  });

  const noOfProjects = reviews.length;
  let totalTeams = 0;
  let teamMembersCount = 0;
  let individualMembersCount = 0;

  reviews.forEach(r => {
    if (r.team_members) {
      totalTeams++;
      const count = r.team_members.split(',').filter((m: string) => m.trim()).length;
      teamMembersCount += (count + 1); // +1 for the lead
    } else {
      individualMembersCount++;
    }
  });

  return (
    <div className="min-h-screen vintage-classic-canvas text-white relative overflow-x-clip">
      {/* Subtle vintage grain texture */}
      <div className="absolute inset-0 vintage-grain pointer-events-none opacity-40" />

      {/* Background ambient orbs */}
      <div className="absolute top-10 left-10 w-96 h-96 bg-crimson/8 rounded-full blur-[110px] pointer-events-none" />
      <div className="absolute top-1/2 right-10 w-96 h-96 bg-gold/8 rounded-full blur-[110px] pointer-events-none" />
      <div className="absolute bottom-10 left-1/3 w-96 h-96 bg-crimson/6 rounded-full blur-[130px] pointer-events-none" />

      {/* Header */}
      <div className="sticky top-0 z-50 glass-nav">
        <div className="container-responsive flex items-center justify-between h-14 sm:h-16">
          <Link to="/" className="flex items-center gap-1.5 text-white/60 hover:text-white text-xs sm:text-sm transition-colors flex-shrink-0">
            <ArrowLeft className="w-4 h-4" /> <span className="hidden sm:inline">Home</span>
          </Link>
          <div className="flex items-center gap-2 sm:gap-3 flex-shrink-0">
            <img
              src={logoSrc}
              alt="Acadomix Logo"
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                window.dispatchEvent(new CustomEvent('open-lightbox', { detail: { src: logoSrc, alt: 'Acadomix Logo' } }));
              }}
              className="h-10 w-10 sm:h-12 sm:w-12 rounded-xl sm:rounded-2xl object-contain cursor-pointer active:scale-95 transition-transform shadow-lg shadow-crimson/20 border border-gold/30 hover:border-gold"
            />
            <Link
              to="/"
              className="flex flex-col items-start active:scale-95 transition-transform"
            >
              <span className="text-xs sm:text-lg md:text-2xl font-black tracking-[0.1em] sm:tracking-[0.15em] text-gradient uppercase leading-none">
                ACADOMIX
              </span>
              <span className="text-[7px] sm:text-[9px] md:text-[10px] font-extrabold text-gradient tracking-[0.02em] sm:tracking-[0.05em] uppercase leading-none mt-0.5 sm:mt-1">
                {tagline}
              </span>
            </Link>
          </div>
          <div className="flex items-center gap-2">
            <Link to="/admin" className="p-2 text-white/45 hover:text-crimson transition-colors">
              <Shield className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </div>

      <div className="container-responsive py-10 sm:py-16 relative z-10">
        {/* Page Header */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="text-center mb-10 sm:mb-14">
          <h1 className="text-section text-white mb-3">Student <span className="text-gradient">Reviews</span></h1>
          <p className="text-sm sm:text-base text-white/60 mb-8">Real feedback from real students.</p>
          
          {/* Stats */}
          <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center justify-center gap-4 sm:gap-7 px-5 py-5 glass-card rounded-2xl max-w-4xl mx-auto">
            <div className="text-center col-span-2 sm:col-auto">
              <p className="text-2xl sm:text-3xl font-bold text-gradient">{avg}</p>
              <div className="flex gap-0.5 justify-center mt-1">
                <FractionalStars rating={parseFloat(avg)} size="md" />
              </div>
              <p className="text-[11px] sm:text-xs text-white/55 mt-1">Average Rating</p>
            </div>
            
            <div className="hidden sm:block w-px h-10 bg-white/10" />
            
            <div className="text-center">
              <p className="text-2xl sm:text-3xl font-bold text-gradient">{totalStudents}</p>
              <p className="text-[11px] sm:text-xs text-white/55 mt-1">Happy Students</p>
            </div>

            <div className="hidden sm:block w-px h-10 bg-white/10" />
            
            <div className="text-center">
              <p className="text-2xl sm:text-3xl font-bold text-gradient">{noOfProjects}</p>
              <p className="text-[11px] sm:text-xs text-white/55 mt-1">Projects Delivered</p>
            </div>

            <div className="hidden sm:block w-px h-10 bg-white/10" />
            
            <div className="text-center">
              <p className="text-2xl sm:text-3xl font-bold text-gradient">{totalTeams} Team{totalTeams === 1 ? '' : 's'}</p>
              <p className="text-[11px] sm:text-xs text-white/55 mt-1">{teamMembersCount} total members from {totalTeams} team{totalTeams === 1 ? '' : 's'}</p>
            </div>

            <div className="hidden sm:block w-px h-10 bg-white/10" />
            
            <div className="text-center">
              <p className="text-2xl sm:text-3xl font-bold text-gradient">{individualMembersCount}</p>
              <p className="text-[11px] sm:text-xs text-white/55 mt-1">Individuals</p>
            </div>
          </div>

          <div className="mt-4 sm:mt-6 flex flex-col items-center justify-center gap-4 max-w-4xl mx-auto">
            <div className="flex flex-col sm:flex-row items-stretch justify-center gap-4 w-full">
              <Link to="/" className="flex-1 glass-card rounded-2xl p-4 sm:p-5 text-center hover:scale-[1.02] transition-transform cursor-pointer flex flex-col items-center justify-center gap-2">
                <ArrowLeft className="w-5 h-5 sm:w-6 sm:h-6 text-white/50 mb-1" />
                <span className="text-xs sm:text-sm font-bold text-white/80 uppercase tracking-wider">Back to Home</span>
              </Link>
              <div 
                onClick={() => setShowForm(!showForm)} 
                className="flex-1 glass-card rounded-2xl p-4 sm:p-5 text-center hover:scale-[1.02] transition-transform cursor-pointer flex flex-col items-center justify-center gap-2 border border-crimson/20 hover:border-crimson/40"
              >
                <Send className="w-5 h-5 sm:w-6 sm:h-6 text-crimson mb-1" />
                <span className="text-xs sm:text-sm font-bold text-gradient uppercase tracking-wider">{showForm ? 'View All Reviews' : 'Write a Review ✍️'}</span>
              </div>
            </div>
            <Link to="/payment"
              className="btn-payment-luxury w-full sm:w-auto px-8 sm:px-12 py-3.5 sm:py-4 rounded-2xl flex items-center justify-center gap-2.5 shadow-lg"
            >
              <CreditCard className="w-5 h-5 drop-shadow-[0_0_6px_rgba(212,168,83,0.8)]" />
              <span className="text-xs sm:text-sm font-bold uppercase tracking-wider">Do Payment / Pay Online</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </motion.div>

        {/* Success Message */}
        {submitted && (
          <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}
            className="max-w-xl mx-auto mb-10 p-5 sm:p-6 rounded-2xl glass-card text-center border border-green-500/20">
            <CheckCircle className="w-10 h-10 sm:w-12 sm:h-12 text-green-400 mx-auto mb-3" />
            <p className="text-base sm:text-lg font-semibold text-white">Thank you! 🎉</p>
            <p className="text-sm text-white/40 mt-1">Your review will appear once approved.</p>
          </motion.div>
        )}

        {/* Form */}
        {showForm ? (
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="max-w-2xl mx-auto">
            <div className="glass-card rounded-2xl sm:rounded-3xl p-5 sm:p-8 border-gold/20 hover:border-gold/40 transition-colors shadow-[0_0_50px_rgba(212,168,83,0.05)]">
              <h2 className="text-lg sm:text-xl font-bold text-white mb-5 sm:mb-6">Share Your Experience ✍️</h2>
              
              <div className="flex gap-2 p-1 bg-white/5 rounded-xl border border-white/5 mb-6">
                <button type="button" onClick={() => setReviewType('individual')} className={`flex-1 py-2 text-xs font-bold rounded-lg transition-all ${reviewType === 'individual' ? 'bg-gradient-to-r from-crimson to-gold text-white shadow-lg' : 'text-white/30 hover:text-white/60'}`}>INDIVIDUAL</button>
                <button type="button" onClick={() => setReviewType('team')} className={`flex-1 py-2 text-xs font-bold rounded-lg transition-all ${reviewType === 'team' ? 'bg-gradient-to-r from-crimson to-gold text-white shadow-lg' : 'text-white/30 hover:text-white/60'}`}>TEAM PROJECT</button>
              </div>

              <form onSubmit={handleSubmit} className="space-y-4">
                {/* Rating */}
                <div>
                  <label className={labelCls}>Overall Rating</label>
                  <div className="flex items-center gap-2">
                    {[1,2,3,4,5].map(s => (
                      <button key={s} type="button" onClick={() => setRating(s)} onMouseEnter={() => setHoverRating(s)} onMouseLeave={() => setHoverRating(0)} className="p-1 hover:scale-110 transition-transform">
                        <Star className={`w-7 h-7 sm:w-8 sm:h-8 transition-colors ${s <= (hoverRating || rating) ? 'text-gold fill-gold drop-shadow-[0_0_8px_rgba(212,168,83,0.5)]' : 'text-white/15'}`} />
                      </button>
                    ))}
                    <span className="ml-2 text-sm text-white/30">{rating}/5</span>
                  </div>
                </div>

                {reviewType === 'individual' ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div><label className={labelCls}>Your Name</label><input type="text" required value={formData.student_name} onChange={e => setFormData({...formData, student_name: e.target.value})} placeholder="Full Name" className={inputCls} /></div>
                    <div><label className={labelCls}>Phone Number</label><input type="text" inputMode="numeric" pattern="[0-9]{10}" required value={formData.phone} onChange={e => setFormData({...formData, phone: e.target.value.replace(/\D/g, '').slice(0, 10)})} placeholder="10-digit Phone Number" className={inputCls} /></div>
                    <div className="sm:col-span-2"><label className={labelCls}>College</label><input type="text" required value={formData.college_name} onChange={e => setFormData({...formData, college_name: e.target.value})} placeholder="GVPCE, Vizag" className={inputCls} /></div>
                  </div>
                ) : (
                  <div className="space-y-4">
                    <div className="p-4 rounded-2xl bg-white/5 border border-white/5 relative overflow-hidden">
                      <div className="absolute top-0 right-0 w-32 h-32 bg-crimson/5 blur-3xl pointer-events-none" />
                      <div className="flex items-center justify-between mb-4">
                        <label className={labelCls}>How many members in team?</label>
                        <select value={memberCount} onChange={e => setMemberCount(+e.target.value)} className="bg-black border border-white/10 rounded-lg px-2 py-1 text-xs text-white">
                          {[2,3,4,5].map(n => <option key={n} value={n}>{n} Members</option>)}
                        </select>
                      </div>
                      <div className="space-y-3">
                        {[...Array(memberCount)].map((_, i) => (
                          <div key={i} className={`p-3 rounded-xl border transition-all ${i === teamLeadIndex ? 'bg-crimson/10 border-crimson/30' : 'bg-black/50 border-white/5'}`}>
                            <div className="flex items-center gap-3 mb-2">
                              <input type="radio" name="teamLead" checked={i === teamLeadIndex} onChange={() => setTeamLeadIndex(i)} className="w-4 h-4 accent-crimson cursor-pointer" />
                              <label className={`text-xs font-bold ${i === teamLeadIndex ? 'text-crimson' : 'text-white/40'}`}>
                                {i === teamLeadIndex ? 'Team Lead' : `Member ${i + 1}`}
                              </label>
                            </div>
                            <input type="text" required value={teamMembers[i]} onChange={e => {
                              const newMembers = [...teamMembers];
                              newMembers[i] = e.target.value;
                              setTeamMembers(newMembers);
                            }} className={`${inputCls} py-2 sm:py-2.5`} placeholder={`Enter Name`} />
                          </div>
                        ))}
                      </div>
                    </div>
                    
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div><label className={labelCls}>Team Lead Phone Number</label><input type="text" inputMode="numeric" pattern="[0-9]{10}" required value={formData.phone} onChange={e => setFormData({...formData, phone: e.target.value.replace(/\D/g, '').slice(0, 10)})} placeholder="Lead's Phone Number" className={inputCls} /></div>
                      <div><label className={labelCls}>College</label><input type="text" required value={formData.college_name} onChange={e => setFormData({...formData, college_name: e.target.value})} placeholder="GVPCE, Vizag" className={inputCls} /></div>
                    </div>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div><label className={labelCls}>Year of Study</label>
                    <select required value={formData.year_of_study} onChange={e => setFormData({...formData, year_of_study: e.target.value})} className={`${inputCls} [&>option]:bg-surface-2`}>
                      <option value="">Select</option>
                      <option>1st Year</option><option>2nd Year</option><option>3rd Year</option><option>4th Year</option><option>PG/M.Tech</option><option>Working Professional</option>
                    </select>
                  </div>
                  <div><label className={labelCls}>Completion Date</label><DateInput required value={formData.date} onChange={val => setFormData({...formData, date: val})} className={inputCls} /></div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div><label className={labelCls}>Project Type</label>
                    <select required value={formData.project_type} onChange={e => setFormData({...formData, project_type: e.target.value})} className={`${inputCls} [&>option]:bg-surface-2`}>
                      <option value="">Select</option>
                      {projectTypes.map(t => <option key={t}>{t}</option>)}
                    </select>
                  </div>
                  <div><label className={labelCls}>Project Name</label><input type="text" required value={formData.project_name} onChange={e => setFormData({...formData, project_name: e.target.value})} placeholder="Face Recognition" className={inputCls} /></div>
                </div>

                <div><label className={labelCls}>Your Experience</label><textarea required rows={4} value={formData.experience} onChange={e => setFormData({...formData, experience: e.target.value})} placeholder="How was your experience with Acadomix?" className={`${inputCls} resize-none`} /></div>
                <div><label className={labelCls}>Pricing Feedback (Optional)</label><input type="text" value={formData.pricing_review} onChange={e => setFormData({...formData, pricing_review: e.target.value})} placeholder="Affordable, value for money..." className={inputCls} /></div>

                <button type="submit" className="w-full py-3.5 sm:py-4 bg-gradient-to-r from-crimson to-crimson-dark text-white text-sm sm:text-base font-semibold rounded-xl btn-glow shine flex items-center justify-center gap-2">
                  <Send className="w-4 h-4 sm:w-5 sm:h-5" /> Submit Review
                </button>
              </form>
            </div>
          </motion.div>
        ) : (
          <>
            {loading ? (
              <AppleLoader />
            ) : (
              <div className="space-y-6">
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center px-2 gap-4">
                  <div className="w-full sm:w-auto flex-1 max-w-md relative">
                    <input
                      type="text"
                      placeholder="Search by project or member name..."
                      value={searchTerm}
                      onChange={e => setSearchTerm(e.target.value)}
                      className="w-full pl-10 pr-4 py-2 bg-black/50 border border-white/10 rounded-xl text-white text-sm focus:outline-none focus:border-crimson/50 transition-colors"
                    />
                    <svg className="w-4 h-4 text-white/40 absolute left-3.5 top-1/2 -translate-y-1/2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                    </svg>
                  </div>
                  <div className="flex items-center gap-4 w-full sm:w-auto justify-between sm:justify-end">
                    <span className="text-xs text-white/50 font-medium whitespace-nowrap">
                      {sortedReviews.length} result{sortedReviews.length !== 1 ? 's' : ''}
                    </span>
                    <div className="flex items-center gap-2 text-xs">
                      <span className="text-white/40 font-medium">Sort by:</span>
                      <select 
                        value={sortOrder} 
                        onChange={(e) => setSortOrder(e.target.value as 'newest' | 'oldest')}
                        className="bg-black border border-white/10 rounded-lg px-3 py-1.5 text-white/80 focus:outline-none focus:border-crimson/40 transition-colors cursor-pointer"
                      >
                        <option value="newest">Newest First</option>
                        <option value="oldest">Oldest First</option>
                      </select>
                    </div>
                  </div>
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5 lg:gap-6">
                  {sortedReviews.map((r, i) => (
                  <motion.div key={r.id} initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: Math.min(i * 0.03, 0.25), duration: 0.35, ease: "easeOut" }}
                    onClick={() => setSelectedReview(r)}
                    className="glass-card rounded-2xl sm:rounded-3xl p-5 sm:p-6 flex flex-col h-full group cursor-pointer active:scale-[0.98] transition-all">
                    <Quote className="w-8 h-8 text-crimson/50 mb-3 group-hover:text-gold transition-colors" />
                    <p className="text-sm sm:text-base text-white/75 leading-relaxed mb-4 flex-1 italic line-clamp-4">"{r.experience}"</p>
                    {r.pricing_review && <p className="text-xs text-gold/80 mb-3 font-medium">💰 {r.pricing_review}</p>}
                  
                    <div className="flex gap-0.5 mb-3">
                      {[1,2,3,4,5].map(s => <Star key={s} className={`w-4 h-4 ${s <= r.rating ? 'text-gold fill-gold' : 'text-white/10'}`} />)}
                    </div>
                  
                    <div className="flex flex-wrap gap-1.5 mb-4">
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg glass text-crimson/80 text-[10px] sm:text-xs font-medium">
                        <Briefcase className="w-3 h-3" /> {r.project_type}
                      </span>
                      {r.team_members && (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg glass text-gold/80 text-[10px] font-bold uppercase tracking-wider">
                          <Users className="w-3 h-3" /> Team
                        </span>
                      )}
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg glass text-white/55 text-[10px] sm:text-xs font-medium">
                        <Calendar className="w-3 h-3" /> {new Date(r.date).toLocaleDateString('en-IN', { month: 'short', year: 'numeric' })}
                      </span>
                    </div>
                  
                    <div className="flex items-center gap-3 pt-4 border-t border-white/10 mt-auto">
                      <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-gradient-to-br from-crimson to-gold flex items-center justify-center text-white text-[10px] sm:text-xs font-bold flex-shrink-0 shadow-md">
                        {r.student_name.split(' ').map(n => n[0]).join('').slice(0, 2)}
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-white/95 truncate">{r.student_name}</p>
                        {r.team_members && (
                          <p className="text-[10px] text-crimson/70 font-bold uppercase tracking-wider truncate">+ {r.team_members.split(',').length} more members</p>
                        )}
                        <p className="text-[10px] sm:text-xs text-white/55 flex items-center gap-1"><GraduationCap className="w-3 h-3 flex-shrink-0" /> <span className="truncate">{r.year_of_study} · {r.college_name}</span></p>
                      </div>
                    </div>
                    <p className="mt-2 text-[10px] text-white/50 truncate">Project: {r.project_name}</p>
                  </motion.div>
                ))}
              </div>
            </div>
            )}



          </>
        )}
      </div>
      <WhatsAppButton />

      {/* Review Detail Popup — Rendered via Portal for perfect fixed positioning */}
      {typeof document !== 'undefined' && createPortal(
        <AnimatePresence>
          {selectedReview && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.35, ease: 'easeOut' }}
              className="fixed inset-0 z-[150] bg-black/90 backdrop-blur-xl p-3 sm:p-6 flex items-center justify-center overflow-hidden"
              onClick={() => setSelectedReview(null)}
            >
              <motion.div
                initial={{ scale: 0.94, opacity: 0, y: 20 }}
                animate={{ scale: 1, opacity: 1, y: 0 }}
                exit={{ scale: 0.96, opacity: 0, y: 12 }}
                transition={{ type: 'spring', damping: 28, stiffness: 220, mass: 0.9 }}
                className="w-full max-w-lg max-h-[92vh] sm:max-h-[85vh] flex flex-col bg-[#120a16] border border-gold/40 rounded-2xl sm:rounded-[32px] overflow-hidden shadow-[0_25px_70px_rgba(0,0,0,0.95)] relative my-auto"
                onClick={e => e.stopPropagation()}
              >
                {/* Ambient glows */}
                <div className="absolute top-0 right-0 w-64 h-64 bg-crimson/15 rounded-full blur-[80px] pointer-events-none" />
                <div className="absolute bottom-0 left-0 w-64 h-64 bg-gold/10 rounded-full blur-[80px] pointer-events-none" />

                {/* Header */}
                <div className="p-4 sm:p-6 border-b border-white/10 bg-black/40 backdrop-blur-md flex items-center justify-between relative z-10 flex-shrink-0">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-full bg-gradient-to-br from-crimson to-gold flex items-center justify-center text-white font-bold text-base sm:text-lg flex-shrink-0 shadow-lg shadow-crimson/25">
                      {selectedReview.student_name.split(' ').map(n => n[0]).join('').slice(0, 2)}
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm sm:text-base md:text-lg font-bold text-white truncate">{selectedReview.student_name}</p>
                      <p className="text-xs text-white/50 truncate flex items-center gap-1">
                        <GraduationCap className="w-3.5 h-3.5 flex-shrink-0" /> {selectedReview.year_of_study} · {selectedReview.college_name}
                      </p>
                    </div>
                  </div>
                  <button
                    onClick={() => setSelectedReview(null)}
                    className="p-2 sm:p-2.5 bg-white/5 hover:bg-white/10 rounded-full text-white/60 hover:text-white transition-colors flex-shrink-0 active:scale-95"
                    aria-label="Close"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                {/* Body */}
                <div className="p-4 sm:p-6 space-y-4 sm:space-y-5 flex-1 overflow-y-auto custom-scrollbar relative z-10">
                  {/* Team Members */}
                  {selectedReview.team_members && (
                    <div className="p-3.5 sm:p-4 rounded-2xl bg-crimson/10 border border-crimson/25 shadow-inner">
                      <p className="text-[10px] text-crimson/80 uppercase font-bold tracking-widest mb-2 sm:mb-2.5 flex items-center gap-1.5">
                        <Users className="w-3.5 h-3.5" /> Team Members
                      </p>
                      <div className="flex flex-wrap gap-1.5 sm:gap-2">
                        <span className="flex items-center gap-1.5 px-2.5 sm:px-3 py-1 sm:py-1.5 bg-crimson/20 border border-crimson/30 rounded-full text-xs text-white font-semibold shadow-sm">
                          <span className="w-2 h-2 rounded-full bg-crimson inline-block animate-pulse" />
                          {selectedReview.student_name} <span className="text-gold text-[10px] font-bold uppercase">(Lead)</span>
                        </span>
                        {selectedReview.team_members.split(',').filter(m => m.trim()).map((m, i) => (
                          <span key={i} className="flex items-center gap-1.5 px-2.5 sm:px-3 py-1 sm:py-1.5 bg-white/5 border border-white/10 rounded-full text-xs text-white/80">
                            <span className="w-2 h-2 rounded-full bg-gold/70 inline-block" />
                            {m.trim()}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Project Info */}
                  <div className="p-3.5 sm:p-4 rounded-2xl bg-white/[0.02] border border-white/5">
                    <p className="text-[10px] text-white/30 uppercase font-bold tracking-widest mb-1 flex items-center gap-1">
                      <Briefcase className="w-3 h-3 text-gold/70" /> Project Details
                    </p>
                    <p className="text-sm sm:text-base md:text-lg font-bold text-gold">{selectedReview.project_name}</p>
                    <div className="flex items-center gap-2 mt-1 text-xs text-white/45 flex-wrap">
                      <span className="text-crimson/80 font-medium">{selectedReview.project_type}</span>
                      <span>·</span>
                      <span className="flex items-center gap-1">
                        <Calendar className="w-3 h-3" /> {selectedReview.date ? new Date(selectedReview.date).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' }) : 'Verified Review'}
                      </span>
                    </div>
                  </div>

                  {/* Rating */}
                  <div>
                    <p className="text-[10px] text-white/30 uppercase font-bold tracking-widest mb-1.5 sm:mb-2 flex items-center gap-1">
                      <Star className="w-3 h-3 text-gold" /> Rating
                    </p>
                    <div className="flex items-center gap-2">
                      <div className="flex gap-1">
                        {[1,2,3,4,5].map(j => (
                          <Star key={j} className={`w-4 h-4 sm:w-5 sm:h-5 ${j <= selectedReview.rating ? 'fill-gold text-gold' : 'text-white/10'}`} />
                        ))}
                      </div>
                      <span className="text-xs text-gold/90 font-bold bg-gold/10 px-2 py-0.5 rounded-md border border-gold/20">
                        {selectedReview.rating}.0 / 5.0
                      </span>
                    </div>
                  </div>

                  {/* Experience */}
                  <div>
                    <p className="text-[10px] text-white/30 uppercase font-bold tracking-widest mb-1.5 sm:mb-2 flex items-center gap-1">
                      <Quote className="w-3 h-3 text-crimson" /> Experience
                    </p>
                    <p className="text-xs sm:text-sm md:text-base text-white/85 leading-relaxed italic border-l-2 border-gold/40 pl-3 sm:pl-4 py-1 bg-white/[0.01] rounded-r-xl">
                      "{selectedReview.experience}"
                    </p>
                  </div>

                  {/* Pricing */}
                  {selectedReview.pricing_review && (
                    <div className="p-3 sm:p-3.5 rounded-2xl bg-emerald-500/10 border border-emerald-500/20">
                      <p className="text-[10px] text-emerald-400/80 uppercase tracking-widest font-bold mb-1">Feedback on Pricing</p>
                      <p className="text-xs sm:text-sm text-emerald-300 italic">"{selectedReview.pricing_review}"</p>
                    </div>
                  )}
                </div>

                {/* Footer */}
                <div className="p-4 sm:p-5 border-t border-white/10 bg-black/40 backdrop-blur-md flex flex-col sm:flex-row gap-2.5 sm:gap-3 relative z-10 flex-shrink-0">
                  <button
                    onClick={() => setSelectedReview(null)}
                    className="w-full py-2.5 sm:py-3 px-4 glass rounded-xl text-white/70 hover:text-white text-xs sm:text-sm font-semibold transition-all text-center hover:bg-white/10 active:scale-95"
                  >
                    Close
                  </button>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>,
        document.body
      )}

      {/* Bottom Payment CTA Banner */}
      <div className="container-responsive pb-12 pt-4">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.05 }}
          transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
          className="glass-card rounded-3xl p-6 sm:p-10 text-center border-gold/20"
        >
          <p className="text-xs sm:text-sm text-gold/70 uppercase tracking-widest font-bold mb-2">Ready to get started?</p>
          <h3 className="text-xl sm:text-3xl font-black text-white mb-2">
            Make Your <span className="text-gradient">Payment Online</span>
          </h3>
          <p className="text-sm text-white/35 mb-6 max-w-lg mx-auto">Secure, instant payment processing. Get your project started today!</p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center items-center">
            <Link to="/payment"
              className="btn-payment-luxury px-8 sm:px-12 py-3.5 sm:py-4 rounded-full text-sm sm:text-base flex items-center gap-2.5"
            >
              <CreditCard className="w-5 h-5 drop-shadow-[0_0_6px_rgba(212,168,83,0.8)]" />
              <span>Do Payment / Pay Online</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
            <Link to="/" className="px-8 py-3.5 glass rounded-full text-white/60 hover:text-white text-sm font-semibold transition-colors border border-white/10 hover:border-white/30">
              ← Back to Home
            </Link>
          </div>
        </motion.div>
      </div>

      {/* Floating Go to Top Button */}
      <AnimatePresence>
        {showGoToTop && (
          <motion.button
            initial={{ scale: 0, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0, opacity: 0 }}
            whileHover={{ scale: 1.1 }}
            whileTap={{ scale: 0.9 }}
            onClick={scrollToTop}
            className="fixed bottom-4 sm:bottom-6 left-4 sm:left-6 z-50 px-4 py-3 sm:px-5 sm:py-3.5 rounded-full glass-pill-solid text-gold border border-gold/40 hover:border-gold shadow-lg shadow-gold/20 flex items-center gap-2 group cursor-pointer transition-colors"
            title="Go to Top"
          >
            <ArrowUp className="w-4 h-4 sm:w-5 sm:h-5 text-gold group-hover:-translate-y-0.5 transition-transform" />
            <span className="text-xs sm:text-sm font-bold tracking-wide text-white">Go to Top</span>
          </motion.button>
        )}
      </AnimatePresence>
    </div>
  );
}
