import { motion } from 'framer-motion';
import { MessageSquare, FileSearch, Code2, Rocket } from 'lucide-react';

const steps = [
  { icon: <MessageSquare className="w-6 h-6" />, step: '01', title: 'Share Requirements', desc: 'Tell us your project details, tech stack, deadline, and any specific guidelines.', color: 'text-crimson group-hover:text-crimson-light' },
  { icon: <FileSearch className="w-6 h-6" />, step: '02', title: 'Get a Quote', desc: 'Receive a transparent quote with clear timeline. No hidden charges, ever.', color: 'text-gold group-hover:text-gold-light' },
  { icon: <Code2 className="w-6 h-6" />, step: '03', title: 'We Build It', desc: 'Expert developers start working with regular progress updates.', color: 'text-crimson group-hover:text-crimson-light' },
  { icon: <Rocket className="w-6 h-6" />, step: '04', title: 'Deliver & Support', desc: 'Complete project with source code, documentation, and free support.', color: 'text-gold group-hover:text-gold-light' },
];

export default function HowItWorks() {
  return (
    <section id="how-it-works" className="relative section-glow overflow-hidden vintage-pinstripe">
      <div className="container-responsive relative z-10">
        <motion.div initial={{ opacity: 0, y: 16 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.05 }} transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
          className="section-header">
          <span className="section-badge glass-pill-solid text-gold">How It Works</span>
          <h2 className="text-section text-white">
            Four simple steps.
            <br /><span className="text-gradient">That's all it takes.</span>
          </h2>
          <p className="section-sub">From sharing your requirements to receiving the final project — we keep it simple.</p>
        </motion.div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 lg:gap-5">
          {steps.map((item, i) => (
            <motion.div key={i} initial={{ opacity: 0, y: 18 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.05 }} transition={{ duration: 0.45, delay: Math.min(i * 0.06, 0.2), ease: [0.22, 1, 0.36, 1] }}
              className="glass-card rounded-2xl p-4 sm:p-5 text-center relative group active:bg-white/5 transition-all flex flex-col items-center">
              <span className="absolute top-3 right-3 text-2xl sm:text-3xl font-bold text-white/[0.08] group-hover:text-gold/20 transition-colors">{item.step}</span>
              <div className={`w-11 h-11 sm:w-14 sm:h-14 rounded-xl glass flex items-center justify-center mx-auto mb-3 sm:mb-4 ${item.color} transition-colors`}>
                {item.icon}
              </div>
              <h3 className="text-sm sm:text-base font-semibold text-white mb-1 sm:mb-2">{item.title}</h3>
              <p className="text-xs sm:text-sm text-white/65 leading-relaxed">{item.desc}</p>
            </motion.div>
          ))}
        </div>
        <motion.div initial={{ opacity: 0, y: 14 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.05 }} transition={{ duration: 0.45, delay: 0.15, ease: [0.22, 1, 0.36, 1] }}
          className="text-center mt-10 sm:mt-14">
          <button onClick={() => document.getElementById('contact')?.scrollIntoView({ behavior: 'smooth' })}
            className="inline-flex items-center gap-2 px-6 sm:px-8 py-3 sm:py-4 bg-gradient-to-r from-crimson via-crimson-dark to-gold-dark text-white text-sm sm:text-base font-semibold rounded-full btn-glow shine active:scale-[0.97] transition-transform">
            <Rocket className="w-4 h-4 sm:w-5 sm:h-5" /> Start Your Project Now
          </button>
        </motion.div>
      </div>
    </section>
  );
}
