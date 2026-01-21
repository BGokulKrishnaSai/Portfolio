import { useState, useEffect, useRef } from 'react';
import { Menu, X, Code, Database, Shield, Download, Phone, Mail, MapPin, Github, Linkedin, Award, ArrowRight, TrendingUp, Sparkles, Zap } from 'lucide-react';
import kaliLogo from './assets/kali.svg';

export default function Portfolio() {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [scrollY, setScrollY] = useState(0);
  const [hoveredSkill, setHoveredSkill] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isFading, setIsFading] = useState(false);

  // Audio refs and controls for loader sound
  const audioCtxRef = useRef(null);
  const soundStartedRef = useRef(false);
  const [audioBlocked, setAudioBlocked] = useState(false);

  // Location zoom animation state
  const [isLocZooming, setIsLocZooming] = useState(false);
  const [locStep, setLocStep] = useState(0);
  const locTimersRef = useRef([]);

  const stopTransformerSound = () => {
    const ac = audioCtxRef.current;
    if (ac) {
      try { ac.close(); } catch { /* ignore */ }
      audioCtxRef.current = null;
    }
    soundStartedRef.current = false;
  };

  const startTransformerSound = () => {
    try {
      if (soundStartedRef.current) return; // already playing
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      const ctx = new AudioContext();
      audioCtxRef.current = ctx;

      const master = ctx.createGain(); master.gain.value = 0.45; master.connect(ctx.destination);

      // Main sweeping oscillator (sawtooth for metallic tone)
      const osc = ctx.createOscillator(); osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(60, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(1400, ctx.currentTime + 1.2);

      const oscGain = ctx.createGain();
      oscGain.gain.setValueAtTime(0.0001, ctx.currentTime);
      oscGain.gain.linearRampToValueAtTime(0.7, ctx.currentTime + 0.06);
      oscGain.gain.exponentialRampToValueAtTime(0.08, ctx.currentTime + 2.0);
      oscGain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 6.9);

      const filter = ctx.createBiquadFilter(); filter.type = 'bandpass'; filter.frequency.setValueAtTime(900, ctx.currentTime); filter.Q.value = 6;
      osc.connect(oscGain).connect(filter).connect(master);

      // Metallic noise burst for texture
      const bufferSize = Math.floor(ctx.sampleRate * 0.7);
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        // decaying white noise
        data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize / 4));
      }
      const noise = ctx.createBufferSource(); noise.buffer = buffer;
      const nf = ctx.createBiquadFilter(); nf.type = 'highpass'; nf.frequency.setValueAtTime(1800, ctx.currentTime);
      const ng = ctx.createGain(); ng.gain.setValueAtTime(0.3, ctx.currentTime);
      noise.connect(nf).connect(ng).connect(master);

      // Start nodes
      noise.start(ctx.currentTime + 0.02);
      osc.start(ctx.currentTime);

      // Stop everything when loader finishes (7s) -- also guard for earlier stop
      const stopAt = ctx.currentTime + 7.05;
      try { osc.stop(stopAt); } catch { void 0; }
      try { noise.stop(stopAt); } catch { void 0; }

      audioCtxRef.current._stopAt = stopAt;
      soundStartedRef.current = true;

      ctx.resume().then(() => setAudioBlocked(false)).catch(() => setAudioBlocked(true));
    } catch (e) {
      console.error('Audio start failed', e);
    }
  };

  // Auto start/stop sound when loader state changes
  useEffect(() => {
    if (isLoading) startTransformerSound();
    if (!isLoading) {
      stopTransformerSound();
      // loader finished — clear any typing timers if present
      // no AI typing active
    }
    return () => { stopTransformerSound(); };
  }, [isLoading]);
  // Keep loader visible for 7s; begin fade slightly before remove for smoothness
  useEffect(() => {
    const fadeTimer = setTimeout(() => setIsFading(true), 6500);
    const removeTimer = setTimeout(() => setIsLoading(false), 7000);
    return () => {
      clearTimeout(fadeTimer);
      clearTimeout(removeTimer);
    };
  }, []);

  useEffect(() => {
    // Hide page scrollbar while loading to prevent scrolling behind overlay
    if (isLoading) {
      document.documentElement.style.overflow = 'hidden';
    } else {
      document.documentElement.style.overflow = '';
    }
    return () => { document.documentElement.style.overflow = ''; };
  }, [isLoading]);

  useEffect(() => {
    let ticking = false;
    const handleScroll = () => {
      if (!ticking) {
        window.requestAnimationFrame(() => {
          setScrollY(window.scrollY);
          ticking = false;
        });
        ticking = true;
      }
    };
    
    window.addEventListener('scroll', handleScroll, { passive: true });

    // DEBUG: log clicked element and topmost element at pointer to diagnose click blocking
    const debugClick = (e) => {
      try {
        const { clientX, clientY, target } = e;
        const top = document.elementFromPoint(clientX, clientY);
        console.log('[DEBUG CLICK] event.target:', target);
        console.log('[DEBUG CLICK] elementFromPoint:', top);
        if (target && target !== top) {
          console.log('[DEBUG CLICK] different target vs top element - possibly overlay blocking');
        }
      } catch (err) { console.error('debugClick failed', err); }
    };
    document.addEventListener('click', debugClick, true);

    return () => {
      window.removeEventListener('scroll', handleScroll);
      document.removeEventListener('click', debugClick, true);
    };
  }, []);

  const scrollToSection = (id) => {
    const element = document.getElementById(id);
    element?.scrollIntoView({ behavior: 'smooth' });
    setIsMenuOpen(false);
  };

  // Location helpers and controls
  function getLocScale(step) {
    const scales = [1, 1.6, 2.8, 5.0, 8.5, 14];
    const s = Math.max(0, Math.min(scales.length - 1, step));
    return scales[s];
  }
  function getLocLabel(step) {
    const labels = ['Earth', 'World', 'Asia', 'India', 'Andhra Pradesh', 'Vijayawada'];
    const s = Math.max(0, Math.min(labels.length - 1, step));
    return labels[s];
  }

  function startLocationZoom() {
    console.log('startLocationZoom invoked');
    if (isLocZooming) return;
    setIsLocZooming(true);
    setLocStep(0);
    locTimersRef.current.forEach((t) => clearTimeout(t));
    locTimersRef.current = [];
    const steps = [600, 600, 600, 600, 600, 1200];
    let cumulative = 0;
    steps.forEach((dur, idx) => {
      cumulative += dur;
      const t = setTimeout(() => {
        console.log('setting loc step', idx);
        setLocStep(idx);
        if (idx === steps.length - 1) {
          const endT = setTimeout(() => {
            setIsLocZooming(false);
            setLocStep(0);
            locTimersRef.current = [];
          }, 1200);
          locTimersRef.current.push(endT);
        }
      }, cumulative);
      locTimersRef.current.push(t);
    });
  }
  function cancelLocationZoom() {
    setIsLocZooming(false);
    setLocStep(0);
    locTimersRef.current.forEach((t) => clearTimeout(t));
    locTimersRef.current = [];
  }



  return (
    <div className="relative bg-gradient-to-br from-white via-gray-50 to-gray-200 text-slate-900 min-h-screen overflow-x-hidden">
      {isLoading && (
        <div className={`fixed inset-0 z-[9999] flex items-center justify-center bg-black ${isFading ? 'opacity-0 pointer-events-none' : 'opacity-100'} transition-opacity duration-500`}>
          <div className="flex flex-col items-center gap-4 relative">

            {/* Official Kali logo (provided) */}
            <div className="relative w-48 h-48 flex items-center justify-center">
              <img src={kaliLogo} alt="Kali Linux logo" className="w-48 h-48 filter invert brightness-110" />
              <span className="loader-shine absolute left-0 right-0 h-20 -bottom-20 pointer-events-none"></span>
            </div>

            {/* Loading bar (fills over the 7s loader duration) */}
            <div className="w-48 mt-4">
              <div className="w-full h-2 bg-white/10 rounded-full overflow-hidden">
                <div className="loader-fill h-full bg-white/80"></div>
              </div>
            </div>

            <div className="text-slate-200 font-bold text-xl tracking-wider mt-2">Loading</div>
            {audioBlocked && (
              <div className="text-sm text-gray-300 mt-2">Tap the screen to enable sound</div>
            )}
          </div>
        </div>
      )}



      <div className="fixed inset-0 pointer-events-none z-0">
        <div className="absolute top-0 right-0 w-80 h-80 bg-gray-300/40 rounded-full blur-3xl animate-float"></div>
        <div className="absolute bottom-20 left-0 w-72 h-72 bg-gray-200/40 rounded-full blur-3xl animate-float" style={{ animationDelay: '2s' }}></div>
        <div className="absolute top-1/3 left-1/2 w-96 h-96 bg-gray-400/30 rounded-full blur-3xl animate-float" style={{ animationDelay: '4s' }}></div>
        <div className="absolute -top-10 left-10 w-32 h-32 bg-gray-500/50 rounded-full blur-2xl animate-bounce-slow"></div>
        <div className="absolute bottom-32 right-20 w-40 h-40 bg-gray-300/40 rounded-full blur-3xl animate-pulse-slow"></div>
      </div>

      <nav className={`fixed w-full z-50 transition-all duration-500 border-b-6 border-black ${scrollY > 50 ? 'bg-white/90 backdrop-blur-lg border-black shadow-xl' : 'bg-transparent'}`}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="-ml-6 md:-ml-8 lg:-ml-12 text-3xl font-black drop-shadow-lg border-2 border-gray-900 rounded-2xl px-5 py-2 bg-white/95 backdrop-blur-sm" style={{ boxShadow: '6px 6px 0px rgba(0,0,0,0.45)' }}>
              <span className="text-slate-900 flex items-center">
                <span className="font-black text-2xl">Gokul</span>
              </span>
            </div>
            
            <div className="hidden md:flex gap-6 items-center">
              {['about', 'skills', 'projects', 'contact'].map((item) => (
                <button
                  key={item}
                  onClick={() => scrollToSection(item)}
                  className="capitalize text-sm font-black text-slate-700 hover:text-purple-600 transition-all duration-300 relative group hover:scale-110 hover:rotate-1"
                >
                  {item}
                  <span className="absolute -bottom-1 left-0 w-full h-1 bg-gradient-to-r from-pink-400 to-purple-400 scale-x-0 group-hover:scale-x-100 transition-transform duration-300 rounded-full"></span>
                </button>
              ))}
            </div>

            <button
              onClick={() => setIsMenuOpen(!isMenuOpen)}
              className="md:hidden p-2 text-slate-600 hover:text-purple-600 hover:scale-125 transition-transform"
            >
              {isMenuOpen ? <X size={28} className="animate-spin" /> : <Menu size={28} />}
            </button>
          </div>

          {isMenuOpen && (
            <div className="md:hidden pb-4 space-y-2 border-t-6 border-gray-500 bg-gradient-to-b from-gray-100 to-white rounded-b-3xl animate-slideInDown">
              {['about', 'skills', 'projects', 'contact'].map((item) => (
                <button
                  key={item}
                  onClick={() => scrollToSection(item)}
                  className="block w-full text-left capitalize text-sm font-bold text-slate-700 hover:text-purple-600 hover:bg-white/50 transition-all py-3 px-4 rounded-2xl"
                >
                  ✨ {item}
                </button>
              ))}
            </div>
          )}
        </div>
      </nav>

      <section id="hero" className="pt-32 pb-20 px-4 sm:px-6 lg:px-8 relative z-10 m-4 border-6 border-gray-600 rounded-3xl shadow-lg" style={{ boxShadow: '8px 8px 0px rgba(31, 41, 55, 0.25)' }}>
        <div className="max-w-7xl mx-auto">
          <div className="grid md:grid-cols-2 gap-12 items-center">
            <div className="space-y-8 animate-fadeInUp">
              <div className="space-y-4">
                <div className="inline-block animate-bounce-slow mb-4">
                  <span className="text-6xl">🤖</span>
                </div>
                <h1 className="text-6xl md:text-7xl font-black leading-tight drop-shadow-lg outline-text">
                  I'm <span className="bg-gradient-to-r from-white to-slate-300 bg-clip-text text-transparent outline-text">B Gokul</span>
                  <br />
                  <span className="bg-gradient-to-r from-white to-slate-300 bg-clip-text text-transparent outline-text">Krishna Sai.</span>
                </h1>
                <div className="w-32 h-2 bg-gradient-to-r from-white to-slate-300 rounded-full animate-pulse-slow"></div>

                {/* AI typed subtitle */}
    
              </div>
              
              <p className="text-xl text-slate-700 font-bold drop-shadow-sm flex items-center gap-3">
                <img src={kaliLogo} alt="hacking logo" className="w-8 h-8 rounded-full bg-gray-100 p-1 shadow-sm" />
                <span className="ml-1">Software Engineer & Full-Stack Developer</span>
              </p>

              <p className="text-lg text-slate-700 leading-relaxed max-w-2xl font-semibold">
                I build awesome, scalable web applications with a dash of creativity! 💫 Full-stack dev, cloud enthusiast, and security advocate crafting solutions that are fun, fast, and bulletproof.
              </p>

              <div className="flex gap-4 pt-4 flex-wrap">
                <a
                  href="https://c0610cf4-f2b1-460c-a855-bfa18f34a5ec.filesusr.com/ugd/0baf2b_63500e69fa51451ba1fe0671d420dbc4.pdf"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-8 py-4 bg-gradient-to-r from-gray-600 to-gray-700 text-white rounded-3xl font-bold hover:shadow-xl transition-all duration-300 flex items-center gap-2 transform hover:scale-110 hover:-rotate-2 active:scale-95 border-3 border-gray-600"
                >
                  <Download size={20} />
                  Download Resume
                </a>
                <button
                  onClick={() => scrollToSection('contact')}
                  className="px-8 py-4 border-4 border-gray-600 text-gray-700 rounded-3xl font-bold hover:bg-gray-100 transition-all duration-300 transform hover:scale-110 hover:rotate-2 active:scale-95 hover:shadow-lg bg-white"
                >
                  Let's Chat! 💬
                </button>
              </div>
            </div>

            <div className="hidden md:flex items-center justify-center animate-fadeInUp" style={{ animationDelay: '200ms' }}>
              <div className="relative w-80 h-80">
                {/* Orbiting globe */}
                <div className="absolute inset-0 flex items-center justify-center">
                  <div className="absolute w-96 h-96 rounded-full border-2 border-gray-300 opacity-30 animate-spin-slow"></div>
                  <div className="absolute w-96 h-96 rounded-full border-2 border-gray-500 opacity-20 animate-spin" style={{ animationDuration: '8s', animationDirection: 'reverse' }}></div>
                </div>

                {/* Floating globes around laptop */}
                <div className="absolute top-0 left-1/2 transform -translate-x-1/2 animate-orbit" style={{ animationDuration: '6s' }}>
                  <span className="text-3xl drop-shadow-lg">🌍</span>
                </div>
                <div className="absolute bottom-0 right-0 animate-orbit" style={{ animationDuration: '6s', animationDelay: '2s' }}>
                  <span className="text-3xl drop-shadow-lg">🌎</span>
                </div>
                <div className="absolute bottom-1/4 left-0 animate-orbit" style={{ animationDuration: '6s', animationDelay: '4s' }}>
                  <span className="text-3xl drop-shadow-lg">🌏</span>
                </div>

                {/* Laptop SVG */}
                <svg viewBox="0 0 400 400" className="w-full h-full relative z-10 animate-float" style={{ animationDuration: '4s' }}>
                  {/* Screen background */}
                  <rect x="60" y="40" width="280" height="220" rx="20" fill="#DC2626" stroke="#000" strokeWidth="6"/>
                  {/* Screen inner */}
                  <rect x="70" y="50" width="260" height="200" rx="15" fill="#FEE2E2" stroke="#000" strokeWidth="3"/>
                  {/* Code lines on screen */}
                  <rect x="85" y="65" width="140" height="6" rx="3" fill="#000"/>
                  <rect x="85" y="85" width="120" height="6" rx="3" fill="#DC2626"/>
                  <rect x="85" y="105" width="160" height="6" rx="3" fill="#000"/>
                  <rect x="85" y="125" width="100" height="6" rx="3" fill="#DC2626"/>
                  <rect x="85" y="145" width="150" height="6" rx="3" fill="#000"/>
                  <rect x="85" y="165" width="110" height="6" rx="3" fill="#DC2626"/>
                  <rect x="85" y="185" width="130" height="6" rx="3" fill="#000"/>
                  <rect x="85" y="205" width="90" height="6" rx="3" fill="#DC2626"/>
                  {/* Screen bezel bottom */}
                  <rect x="60" y="260" width="280" height="40" rx="10" fill="#000" stroke="#000" strokeWidth="3"/>
                  {/* Screen stand */}
                  <rect x="190" y="300" width="20" height="50" fill="#DC2626" stroke="#000" strokeWidth="4"/>
                  {/* Stand base */}
                  <ellipse cx="200" cy="360" rx="50" ry="15" fill="#DC2626" stroke="#000" strokeWidth="4"/>
                  {/* Glow effect circles */}
                  <circle cx="200" cy="150" r="120" fill="none" stroke="#DC2626" strokeWidth="2" opacity="0.3"/>
                  <circle cx="200" cy="150" r="100" fill="none" stroke="#000" strokeWidth="1" opacity="0.2"/>
                </svg>
                
                {/* Floating code icons */}
                <div className="absolute top-10 left-0 text-4xl animate-bounce" style={{ animationDelay: '0s', animationDuration: '2s' }}>
                  {'</>'}
                </div>
                <div className="absolute top-32 right-0 text-4xl animate-bounce" style={{ animationDelay: '0.3s', animationDuration: '2s' }}>
                  💻
                </div>
                <div className="absolute bottom-16 left-10 text-4xl animate-bounce" style={{ animationDelay: '0.6s', animationDuration: '2s' }}>
                  ⚙️
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section id="about" className="py-20 px-4 sm:px-6 lg:px-8 relative z-10 m-4 border-6 border-gray-600 rounded-3xl shadow-lg" style={{ boxShadow: '8px 8px 0px rgba(31, 41, 55, 0.25)' }}>
        <div className="max-w-7xl mx-auto">
          <h2 className="text-5xl font-black mb-12 text-center drop-shadow-lg outline-text">
            <span className="bg-gradient-to-r from-gray-700 to-gray-400 bg-clip-text text-transparent outline-text">About Me</span> 👋
          </h2>
          <div className="grid md:grid-cols-2 gap-12">
            <div className="space-y-4 animate-fadeInUp" style={{ animationDelay: '200ms' }}>
              <p className="text-lg text-slate-700 leading-relaxed font-semibold">
                Hey there! 🎉 I'm a Computer Science student with a passion for building cool stuff and keeping it secure. I love blending creativity with code to make amazing digital experiences!
              </p>
              <p className="text-lg text-slate-700 leading-relaxed font-semibold">
                Currently crushing it as a Cyber Security Intern at AICTE! 🔐 Always learning, always growing, and always ready for the next challenge. My mission? Build products that don't just work—they wow! ✨
              </p>
              <div className="grid sm:grid-cols-2 gap-3 pt-4">
                {[ 
                  '3+ full-stack projects delivered',
                  'Cloud & security focused',
                  'Loves clean UI + UX',
                  'Open to freelance & collabs'
                ].map((item, idx) => (
                  <div key={idx} className="flex items-center gap-2 px-3 py-2 border-2 border-gray-500 rounded-2xl bg-white/60 shadow-sm" style={{ boxShadow: '3px 3px 0px rgba(31,41,55,0.08)' }}>
                    <span className="text-gray-700">★</span>
                    <span className="text-sm font-semibold text-slate-800">{item}</span>
                  </div>
                ))}
              </div>
            </div>
            <div className="space-y-6 animate-fadeInUp" style={{ animationDelay: '400ms' }}>
              <div className="p-6 bg-gradient-to-br from-gray-200 to-gray-300 rounded-3xl border-4 border-gray-500 hover:shadow-2xl transition-all duration-300 transform hover:scale-105 hover:rotate-1 cursor-pointer group" style={{ boxShadow: '4px 4px 0px rgba(31,41,55,0.08)' }}>
                <div className="text-4xl mb-3 group-hover:animate-bounce">🎓</div>
                <h3 className="text-xl font-black mb-2 text-slate-900">Education</h3>
                <p className="text-slate-800 font-bold">B.Tech in Computer Science & IT</p>
                <p className="text-sm text-slate-700 mt-2 font-semibold">Graduating: 2026 🏁</p>
                <p className="text-sm text-slate-700 font-semibold">Focus: Full-Stack • Cloud • Security</p>
              </div>
              <div className="p-6 bg-gradient-to-br from-gray-200 to-gray-300 rounded-3xl border-4 border-gray-500 hover:shadow-2xl transition-all duration-300 transform hover:scale-105 hover:rotate-1 cursor-pointer group">
                <div className="text-4xl mb-3 group-hover:animate-bounce">💡</div>
                <h3 className="text-xl font-black mb-2 text-slate-900">Expertise</h3>
                <p className="text-slate-800 font-bold">Full-Stack Dev & Security</p>
                <p className="text-sm text-slate-700 mt-2 font-semibold">Making the web safer & cooler! 🛡️</p>
              </div>
              <div onPointerDown={() => { console.log('loc pointerdown'); startLocationZoom(); }} onClick={() => { console.log('loc clicked'); startLocationZoom(); }} role="button" tabIndex={0} onKeyDown={(e) => { if (e.key === 'Enter') { console.log('loc keydown'); startLocationZoom(); } }} style={{ zIndex: 60, pointerEvents: 'auto' }} className="p-6 bg-gradient-to-br from-gray-300 to-gray-400 rounded-3xl border-4 border-gray-500 hover:shadow-2xl transition-all duration-300 transform hover:scale-105 hover:-rotate-1 cursor-pointer group">
                <div className="text-4xl mb-3 group-hover:animate-bounce">📍</div>
                <h3 className="text-xl font-black mb-2 text-slate-900">Location</h3>
                <p className="text-slate-800 font-bold">Vijayawada, India</p>
                <p className="text-sm text-slate-700 mt-2 font-semibold">Building dreams one line at a time!</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section id="skills" className="py-24 px-4 sm:px-6 lg:px-8 relative z-10 bg-gradient-to-r from-gray-100/50 to-gray-200/50 rounded-3xl mx-4 border-6 border-gray-600 m-4 shadow-lg" style={{ boxShadow: '8px 8px 0px rgba(31,41,55,0.12)' }}>
        {/* Orbiting globs behind the skills content (match UI colors) */}
        <div className="absolute inset-0 pointer-events-none z-10">
          <div className="absolute top-4 left-6 w-28 h-28 rounded-full opacity-95 bg-gradient-to-br from-pink-200 to-pink-300 animate-orbit" style={{ animationDuration: '9s', animationDelay: '0s', mixBlendMode: 'multiply', boxShadow: '0 10px 30px rgba(0,0,0,0.06)' }} aria-hidden="true"></div>
          <div className="absolute top-6 right-10 w-32 h-32 rounded-full opacity-90 bg-gradient-to-br from-gray-300 to-gray-400 animate-orbit" style={{ animationDuration: '11s', animationDelay: '0.8s', mixBlendMode: 'multiply', boxShadow: '0 10px 30px rgba(0,0,0,0.06)' }} aria-hidden="true"></div>
          <div className="absolute left-1/2 top-10 w-20 h-20 rounded-full opacity-95 bg-gradient-to-br from-green-200 to-emerald-300 animate-orbit" style={{ animationDuration: '8s', animationDelay: '1.6s', transform: 'translateX(-50%)', mixBlendMode: 'multiply', boxShadow: '0 10px 30px rgba(0,0,0,0.06)' }} aria-hidden="true"></div>
          <div className="absolute bottom-6 left-12 w-32 h-32 rounded-full opacity-90 bg-gradient-to-br from-amber-200 to-amber-300 animate-orbit" style={{ animationDuration: '12s', animationDelay: '0.4s', mixBlendMode: 'multiply', boxShadow: '0 10px 30px rgba(0,0,0,0.06)' }} aria-hidden="true"></div>
          <div className="absolute bottom-4 right-6 w-20 h-20 rounded-full opacity-95 bg-gradient-to-br from-pink-100 to-slate-200 animate-orbit" style={{ animationDuration: '10s', animationDelay: '1.2s', mixBlendMode: 'multiply', boxShadow: '0 10px 30px rgba(0,0,0,0.06)' }} aria-hidden="true"></div>
        </div>

        <div className="max-w-7xl mx-auto relative z-20">
          <h2 className="text-5xl font-black mb-12 text-center drop-shadow-lg outline-text">
            <span className="bg-gradient-to-r from-gray-800 to-gray-500 bg-clip-text text-transparent outline-text">My Skills</span> 🎯
          </h2>

          {/* Location Zoom Overlay */}
          {isLocZooming && (
            <div className={`fixed inset-0 z-[9999] flex items-center justify-center bg-black/90 loc-backdrop-fade loc-overlay`} onClick={() => cancelLocationZoom()}>
              {/* animated background shapes (match page background) */}
              <div className="absolute inset-0 pointer-events-none z-0">
                <div className="absolute -top-8 right-8 w-52 h-52 bg-gray-300/40 rounded-full blur-3xl animate-float" style={{ mixBlendMode: 'screen' }}></div>
                <div className="absolute bottom-8 left-8 w-40 h-40 bg-gray-200/40 rounded-full blur-3xl animate-pulse-slow" style={{ animationDelay: '0.8s', mixBlendMode: 'screen' }}></div>
                <div className="absolute top-1/3 left-1/2 w-72 h-72 bg-gray-400/24 rounded-full blur-3xl animate-float" style={{ transform: 'translateX(-50%)', animationDelay: '2s', mixBlendMode: 'screen' }}></div>
              </div>

              <div className="relative z-10 flex flex-col items-center gap-6 loc-entry" onClick={(e) => e.stopPropagation()}>
                <div className="loc-globe-wrapper relative overflow-hidden rounded-full" style={{ width: 'min(70vmin, 720px)', height: 'min(70vmin, 720px)' }}>
                  <div className="loc-globe" style={{ transform: `scale(${getLocScale(locStep)})` }} aria-hidden="true">
                    {/* Stylized globe with rotating rings */}
                    <svg viewBox="0 0 200 200" className="w-full h-full">
                      <defs>
                        <linearGradient id="g" x1="0%" y1="0%" x2="100%" y2="100%">
                          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.06" />
                          <stop offset="100%" stopColor="#cbd5e1" stopOpacity="0.06" />
                        </linearGradient>
                      </defs>
                      <circle cx="100" cy="100" r="90" fill="url(#g)" stroke="rgba(255,255,255,0.06)" strokeWidth="2" />
                      <g className="globe-rings" stroke="rgba(255,255,255,0.06)" strokeWidth="1">
                        <ellipse cx="100" cy="100" rx="82" ry="42" fill="none"></ellipse>
                        <ellipse cx="100" cy="100" rx="62" ry="22" transform="rotate(30 100 100)" fill="none"></ellipse>
                        <ellipse cx="100" cy="100" rx="52" ry="14" transform="rotate(60 100 100)" fill="none"></ellipse>
                      </g>

                      {/* marker (approx location of Vijayawada) - layered pulse rings + core */}
                      <g className="loc-marker" transform="translate(135,120)">
                        <circle className="loc-marker-ring" cx="0" cy="0" r="14" />
                        <circle className="loc-marker-ring delay" cx="0" cy="0" r="20" />
                        <circle className="loc-marker-core" cx="0" cy="0" r="6" />
                      </g>
                    </svg>
                  </div>
                </div>

                <div className="loc-label text-white">{getLocLabel(locStep)}</div>

                <div className="flex gap-2 mt-2">
                  <button className="loc-close" onClick={() => cancelLocationZoom()}>Close</button>
                </div>
              </div>
            </div>
          )}
          
          <div className="grid md:grid-cols-2 lg:grid-cols-5 gap-6">
            {[
              { title: 'Front-End', icon: '🎨', skills: ['HTML/CSS', 'JavaScript', 'React.js'], color: 'from-pink-300 to-purple-300' },
              { title: 'Back-End', icon: '⚙️', skills: ['Node.js', 'Spring Boot', 'REST APIs'], color: 'from-gray-200 to-gray-300' },
              { title: 'Databases', icon: '💾', skills: ['MySQL', 'MongoDB', 'PostgreSQL'], color: 'from-green-300 to-emerald-300' },
                { title: 'Security', icon: '🔐', skills: ['Pen Testing', 'Network Security', 'Vulnerability Assessment'], color: 'from-gray-200 to-gray-300' },
              { title: 'Data Analytics', icon: '📊', skills: ['Data Visualization', 'Statistical Analysis', 'BI'], color: 'from-rose-300 to-pink-300' }
            ].map((skill, idx) => (
              <div key={idx} className="animate-fadeInUp transform transition-all duration-300 cursor-pointer group" style={{ animationDelay: `${idx * 100}ms` }} onMouseEnter={() => setHoveredSkill(idx)} onMouseLeave={() => setHoveredSkill(null)}>
                <div className={`p-6 bg-gradient-to-br ${skill.color} rounded-3xl border-4 border-gray-500 hover:shadow-2xl transition-all duration-300 transform group-hover:scale-110 group-hover:-rotate-3 ${hoveredSkill === idx ? 'scale-110 -rotate-3' : ''}`} style={{ boxShadow: '4px 4px 0px rgba(0, 0, 0, 0.2)' }}>
                  <div className="text-5xl mb-4 transform group-hover:rotate-12 transition-transform">{skill.icon}</div>
                  <h3 className="text-lg font-black mb-4 text-slate-900">{skill.title}</h3>
                  <ul className="space-y-2">
                    {skill.skills.map((s, i) => (
                      <li key={i} className="text-slate-800 text-sm font-bold hover:text-purple-700 transition-colors">✨ {s}</li>
                    ))}
                  </ul>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="experience" className="py-24 px-4 sm:px-6 lg:px-8 relative z-10 m-4 border-6 border-gray-600 rounded-3xl shadow-lg" style={{ boxShadow: '8px 8px 0px rgba(31,41,55,0.12)' }}>
        <div className="max-w-7xl mx-auto">
          <h2 className="text-5xl font-black mb-12 text-center drop-shadow-lg outline-text">
            <span className="bg-gradient-to-r from-gray-800 to-gray-500 bg-clip-text text-transparent outline-text">Experience & Awards</span> 🏆
          </h2>
          
          <div className="space-y-12">
            <div className="animate-fadeInUp bg-gradient-to-r from-gray-200 to-gray-300 border-4 border-gray-500 pl-8 p-6 rounded-3xl shadow-lg hover:shadow-2xl transition-all transform hover:scale-102 hover:-rotate-1" style={{ boxShadow: '6px 6px 0px rgba(31,41,55,0.08)' }}>
              <div className="flex justify-between mb-2 flex-wrap gap-4 items-center">
                <div>
                  <h3 className="text-2xl font-black text-slate-900">🔐 Cyber Security Intern</h3>
                  <p className="text-slate-700 font-bold text-lg">AICTE (EDUSKILLS)</p>
                </div>
                <p className="text-slate-700 font-bold text-lg bg-white/70 px-4 py-2 rounded-full">Jan 2025 - May 2025</p>
              </div>
              <p className="text-slate-800 mb-4 font-semibold">
                Leveled up system efficiency by 20% and kept 3 teams running smoother than butter! 🧈 Got 10% of milestones done ahead of schedule. That's what I call hustle! 💪
              </p>
            </div>

            <div className="pt-8 border-t-4 border-gray-500">
              <h3 className="text-3xl font-black mb-8 text-center text-slate-900 outline-text">
                <span className="bg-gradient-to-r from-gray-800 to-gray-500 bg-clip-text text-transparent outline-text">Professional Certifications</span> 🎖️
              </h3>
              <div className="grid md:grid-cols-3 gap-6">
                {[
                  { title: 'Juniper Junos Certified', org: 'Juniper Networks', emoji: '🌐' },
                  { title: 'Red Hat Certified Developer', org: 'Red Hat', emoji: '🐧' },
                  { title: 'Oracle Cloud Infrastructure Architect', org: 'Oracle', emoji: '☁️' }
                ].map((cert, idx) => (
                  <div key={idx} className="animate-fadeInUp p-6 bg-gradient-to-br from-gray-300 to-gray-500 border-4 border-gray-500 rounded-3xl hover:shadow-2xl transition-all transform hover:scale-110 hover:rotate-2 active:scale-95 group cursor-pointer" style={{ animationDelay: `${idx * 100}ms`, boxShadow: '4px 4px 0px rgba(31,41,55,0.08)' }}>
                    <div className="text-5xl mb-3 transform group-hover:rotate-12 group-hover:scale-125 transition-transform">{cert.emoji}</div>
                    <p className="font-black text-slate-900 mb-2 text-lg">{cert.title}</p>
                    <p className="text-sm text-slate-700 font-bold">{cert.org}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      <section id="projects" className="py-24 px-4 sm:px-6 lg:px-8 relative z-10 m-4 border-6 border-gray-600 rounded-3xl shadow-lg" style={{ boxShadow: '8px 8px 0px rgba(31,41,55,0.12)' }}>
        <div className="max-w-7xl mx-auto">
          <h2 className="text-5xl font-black mb-12 text-center drop-shadow-lg outline-text">
            <span className="bg-gradient-to-r from-gray-800 to-gray-500 bg-clip-text text-transparent outline-text">Cool Projects</span> 🚀
          </h2>
          <div className="grid md:grid-cols-2 gap-8">
            {[
              {
                title: 'E-commerce Platform',
                description: 'Built a super cool online store with React & MongoDB. Manages 500+ products like a boss! 🛍️',
                link: 'https://github.com/BGokulKrishnaSai/Rabbit1',
                emoji: '🛒',
                color: 'from-gray-200 to-gray-300'
              },
              {
                title: 'Library Management',
                description: 'Created a smart library system with Spring Boot and MySQL. Secure login with Okta! 📚',
                link: 'https://github.com/BGokulKrishnaSai/Library',
                emoji: '📖',
                color: 'from-gray-300 to-gray-400'
              },
              {
                title: 'GigFlow',
                description: 'Modern gig economy platform connecting freelancers with opportunities. Real-time magic! ⚡',
                link: 'https://github.com/BGokulKrishnaSai/GigFlow',
                emoji: '💼',
                color: 'from-gray-400 to-gray-500'
              },
              {
                title: 'ExactSpace',
                description: 'Smart space management solution with real-time sync. Organize your world! 🌍',
                link: 'https://github.com/BGokulKrishnaSai/ExactSpace',
                emoji: '📍',
                color: 'from-gray-500 to-gray-600'
              }
            ].map((project, idx) => (
              <div key={idx} className="animate-fadeInUp group border-4 border-gray-500 bg-gradient-to-br from-gray-200 to-gray-300 rounded-3xl overflow-hidden hover:shadow-2xl transition-all transform hover:scale-105 hover:-rotate-1 active:scale-95" style={{ animationDelay: `${idx * 100}ms`, backgroundImage: `linear-gradient(135deg, rgba(31,41,55,0.03) 0%, rgba(255,255,255,0.05) 100%)`, boxShadow: '6px 6px 0px rgba(31,41,55,0.08)' }}>
                <div className="h-40 bg-gradient-to-br from-white/30 to-white/10 flex items-center justify-center border-b-4 border-gray-300 group-hover:from-white/50 transition-all duration-300">
                  <span className="text-7xl transform group-hover:scale-125 group-hover:rotate-12 transition-transform">{project.emoji}</span>
                </div>
                <div className="p-6">
                  <h3 className="text-2xl font-black mb-2 text-slate-900 group-hover:text-purple-700 transition-colors">{project.title}</h3>
                  <p className="text-slate-800 text-sm mb-6 font-bold leading-relaxed">{project.description}</p>
                  <a
                    href={project.link}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 px-6 py-2 bg-white/70 hover:bg-white text-purple-600 font-bold rounded-2xl hover:shadow-lg transition-all transform hover:scale-110 active:scale-95"
                  >
                    Check it out <ArrowRight size={18} className="group-hover:translate-x-1 transition-transform" />
                  </a>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="contact" className="py-24 px-4 sm:px-6 lg:px-8 relative z-10 m-4 border-6 border-gray-600 rounded-3xl shadow-lg" style={{ boxShadow: '8px 8px 0px rgba(31,41,55,0.12)' }}>
        <div className="max-w-7xl mx-auto">
          <h2 className="text-5xl font-black mb-12 text-center drop-shadow-lg outline-text">
            <span className="bg-gradient-to-r from-gray-700 to-gray-400 bg-clip-text text-transparent outline-text">Let's Connect!</span> 💌
          </h2>
          
          <div className="grid md:grid-cols-3 gap-8 mb-12">
            <a href="mailto:2200090236csit@gmail.com" className="group animate-fadeInUp">
              <div className="p-6 bg-gradient-to-br from-gray-200 to-gray-300 border-4 border-gray-500 rounded-3xl hover:shadow-2xl transition-all transform hover:scale-110 hover:-rotate-2 cursor-pointer active:scale-95" style={{ boxShadow: '4px 4px 0px rgba(31,41,55,0.08)' }}>
                <div className="text-5xl mb-4 transform group-hover:bounce transition-transform">✉️</div>
                <p className="font-black text-slate-900 mb-1 text-lg">Email</p>
                <p className="text-slate-700 text-sm font-bold">2200090236csit@gmail.com</p>
              </div>
            </a>

            <a href="tel:+917989171062" className="group animate-fadeInUp" style={{ animationDelay: '100ms' }}>
              <div className="p-6 bg-gradient-to-br from-gray-300 to-gray-400 border-4 border-gray-500 rounded-3xl hover:shadow-2xl transition-all transform hover:scale-110 hover:rotate-2 cursor-pointer active:scale-95" style={{ boxShadow: '4px 4px 0px rgba(31,41,55,0.08)' }}>
                <div className="text-5xl mb-4 transform group-hover:bounce transition-transform">📞</div>
                <p className="font-black text-slate-900 mb-1 text-lg">Phone</p>
                <p className="text-slate-700 text-sm font-bold">+91 7989171062</p>
              </div>
            </a>

            <div className="p-6 bg-gradient-to-br from-gray-400 to-gray-500 border-4 border-gray-500 rounded-3xl animate-fadeInUp" style={{ animationDelay: '200ms', boxShadow: '4px 4px 0px rgba(31,41,55,0.08)' }}>
              <div className="text-5xl mb-4">📍</div>
              <p className="font-black text-slate-900 mb-1 text-lg">Location</p>
              <p className="text-slate-700 text-sm font-bold">Vijayawada, AP, India 🇮🇳</p>
            </div>
          </div>

          <div className="flex justify-center gap-6 mb-12 animate-fadeInUp" style={{ animationDelay: '300ms' }}>
            <a
              href="https://www.linkedin.com/in/bgokulkrishnasai/"
              target="_blank"
              rel="noopener noreferrer"
              className="w-16 h-16 rounded-3xl bg-gradient-to-br from-gray-600 to-gray-700 border-4 border-gray-500 hover:shadow-xl flex items-center justify-center text-white transition-all transform hover:scale-125 hover:rotate-12 active:scale-95 font-black text-2xl" style={{ boxShadow: '4px 4px 0px rgba(31,41,55,0.08)' }}
            >
              in
            </a>
            <a
              href="https://github.com/BGokulKrishnaSai"
              target="_blank"
              rel="noopener noreferrer"
              className="w-16 h-16 rounded-3xl bg-gradient-to-br from-slate-700 to-slate-900 border-4 border-gray-700 hover:shadow-xl flex items-center justify-center text-white transition-all transform hover:scale-125 hover:rotate-12 active:scale-95 text-2xl"
            >
              🐙
            </a>
          </div>

          <div className="text-center border-t-4 border-gray-500 pt-8 animate-fadeInUp" style={{ animationDelay: '400ms' }}>
            <p className="text-slate-700 text-sm font-bold">Made with 💜 by Gokul • 2025</p>
          </div>
        </div>
      </section>

      <style>{`
        @keyframes fadeInUp {
          from { opacity: 0; transform: translateY(30px); }
          to { opacity: 1; transform: translateY(0); }
        }
        @keyframes slideInDown {
          from { opacity: 0; transform: translateY(-20px); }
          to { opacity: 1; transform: translateY(0); }
        }
        @keyframes float {
          0%, 100% { transform: translateY(0px) rotate(0deg); }
          50% { transform: translateY(-30px) rotate(5deg); }
        }
        @keyframes bounce-slow {
          0%, 100% { transform: translateY(0); }
          50% { transform: translateY(-20px); }
        }
        @keyframes pulse-slow {
          0%, 100% { opacity: 0.4; }
          50% { opacity: 1; }
        }
        @keyframes wiggle {
          0%, 100% { transform: rotate(-2deg); }
          50% { transform: rotate(2deg); }
        }
        @keyframes spin-slow {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
        @keyframes orbit {
          0% {
            transform: rotate(0deg) translateX(180px) rotate(0deg);
          }
          100% {
            transform: rotate(360deg) translateX(180px) rotate(-360deg);
          }
        }

        /* Shine animation for Kali loader (bottom -> top sweep) */
        .loader-shine {
          background: linear-gradient(to top, rgba(255,255,255,0), rgba(255,255,255,0.85), rgba(255,255,255,0));
          mix-blend-mode: screen;
          filter: blur(6px);
          animation: shineUp 1.6s ease-in-out infinite;
        }
        @keyframes shineUp {
          0% { transform: translateY(120%); opacity: 0; }
          10% { opacity: 0.6; }
          50% { transform: translateY(-40%); opacity: 0.95; }
          100% { transform: translateY(-160%); opacity: 0; }
        }

        /* Progress fill for loader bar tied to the 7s loader duration */
        .loader-fill { width: 0%; animation: fillBar 7s linear forwards; }
        @keyframes fillBar { 0% { width: 0%; } 100% { width: 100%; } }

        .animate-fadeInUp { animation: fadeInUp 0.8s ease-out forwards; opacity: 0; }        .animate-slideInDown { animation: slideInDown 0.3s ease-out; }
        .animate-float { animation: float 6s ease-in-out infinite; }
        .animate-bounce-slow { animation: bounce-slow 3s ease-in-out infinite; }
        .animate-pulse-slow { animation: pulse-slow 3s ease-in-out infinite; }
        .animate-wiggle { animation: wiggle 0.5s ease-in-out infinite; }
        .animate-spin-slow { animation: spin-slow 20s linear infinite; }
        .animate-orbit { animation: orbit 6s linear infinite; }

        .outline-text {
          -webkit-text-stroke: 2px #1f2937; /* slate-800 */
          text-stroke: 2px #1f2937;
        }
        html { scroll-behavior: smooth; }
        html { scroll-behavior: smooth; }
        ::-webkit-scrollbar { width: 12px; }
        ::-webkit-scrollbar-track { background: linear-gradient(to bottom, #ffffff, #f1f5f9); }
        ::-webkit-scrollbar-thumb { background: linear-gradient(to bottom, #94a3b8, #475569); border-radius: 10px; }
        ::-webkit-scrollbar-thumb:hover { background: linear-gradient(to bottom, #64748b, #334155); }
      `}</style>
    </div>
  );
}
