import React from 'react';
import { useAuth } from '../lib/AuthContext';
import { motion } from 'motion/react';
import { Heart, Sparkles } from 'lucide-react';

export const Landing = () => {
  const { login } = useAuth();

  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-6 romantic-gradient font-sans overflow-hidden">
      <div className="absolute inset-0 pointer-events-none">
        {[...Array(6)].map((_, i) => (
          <motion.div
            key={i}
            initial={{ y: '110vh', x: `${Math.random() * 100}vw`, opacity: 0 }}
            animate={{ 
              y: '-20vh', 
              opacity: [0, 0.4, 0],
              rotate: 360
            }}
            transition={{ 
              duration: 10 + Math.random() * 10, 
              repeat: Infinity, 
              delay: Math.random() * 20,
              ease: "linear"
            }}
            className="absolute text-romantic-300"
          >
            <Heart size={20 + Math.random() * 30} fill="currentColor" />
          </motion.div>
        ))}
      </div>

      <motion.div
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.8, ease: "easeOut" }}
        className="relative z-10 text-center"
      >
        <div className="inline-block mb-4 p-2 bg-white/30 backdrop-blur-sm rounded-2xl border border-white/40">
           <Heart className="w-12 h-12 text-romantic-500 fill-romantic-500 drop-shadow-sm" />
        </div>
        
        <h1 className="text-6xl md:text-8xl font-display font-bold text-slate-800 mb-4 tracking-tighter">
          KissSync<span className="text-romantic-500 font-sans text-4xl">💋</span>
        </h1>
        
        <p className="text-xl md:text-2xl text-slate-600 mb-12 max-w-lg mx-auto font-light leading-relaxed">
          The romantic, real-time app that keeps lovers connected through <span className="text-romantic-500 font-medium italic">virtual kisses</span>.
        </p>

        <button
          onClick={login}
          className="group relative inline-flex items-center justify-center gap-3 bg-white text-romantic-600 px-10 py-5 rounded-full text-xl font-bold hover:bg-romantic-600 hover:text-white transition-all duration-300 shadow-2xl hover:shadow-romantic-300/50"
        >
          <Sparkles className="w-5 h-5 group-hover:animate-pulse" />
          <span>Enter Our World</span>
          <div className="absolute -inset-1 bg-gradient-to-r from-romantic-300/50 to-lavender-300/50 rounded-full blur opacity-50 group-hover:opacity-100 transition duration-1000 group-hover:duration-200"></div>
        </button>

        <div className="mt-16 flex items-center justify-center gap-8 opacity-50">
           <div className="text-center">
             <div className="text-2xl font-display font-bold text-slate-700">∞</div>
             <p className="text-[10px] uppercase tracking-tighter font-bold">Kisses Sent</p>
           </div>
           <div className="h-6 w-[1px] bg-slate-300"></div>
           <div className="text-center">
             <div className="text-2xl font-display font-bold text-slate-700">100%</div>
             <p className="text-[10px] uppercase tracking-tighter font-bold">Privacy</p>
           </div>
        </div>
      </motion.div>
    </div>
  );
};
