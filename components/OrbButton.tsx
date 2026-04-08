
import React from 'react';
import { motion } from 'framer-motion';

interface OrbButtonProps {
  onClick?: () => void;
  icon: React.ReactNode;
  className?: string;
  color?: string;
}

export const OrbButton: React.FC<OrbButtonProps> = ({ onClick, icon, className = '', color = '#a855f7' }) => {
  return (
    <motion.button
      whileHover={{ scale: 1.1 }}
      whileTap={{ scale: 0.95 }}
      onClick={onClick}
      className={`relative w-16 h-16 rounded-full flex items-center justify-center cursor-pointer group ${className}`}
      style={{ 
        background: `radial-gradient(circle at 30% 30%, ${color}dd, ${color}99)`,
        boxShadow: `0 0 20px ${color}44, inset 0 0 15px rgba(255,255,255,0.3)`
      }}
    >
      {/* Outer Glow Ring */}
      <motion.div
        animate={{ 
          scale: [1, 1.2, 1],
          opacity: [0.3, 0.6, 0.3],
          rotate: 360
        }}
        transition={{ 
          duration: 4, 
          repeat: Infinity, 
          ease: "linear" 
        }}
        className="absolute -inset-2 rounded-full border-2 border-dashed"
        style={{ borderColor: `${color}66` }}
      />

      {/* Inner Pulsing Core */}
      <motion.div
        animate={{ 
          scale: [0.8, 1.1, 0.8],
          opacity: [0.5, 0.8, 0.5]
        }}
        transition={{ 
          duration: 2, 
          repeat: Infinity, 
          ease: "easeInOut" 
        }}
        className="absolute inset-2 rounded-full blur-md"
        style={{ backgroundColor: color }}
      />

      {/* Particles/Bubbles */}
      {[...Array(6)].map((_, i) => (
        <motion.div
          key={i}
          animate={{ 
            y: [-10, -40],
            x: [0, (i % 2 === 0 ? 15 : -15)],
            opacity: [0, 0.8, 0],
            scale: [0, 1, 0]
          }}
          transition={{ 
            duration: 2 + Math.random() * 2, 
            repeat: Infinity, 
            delay: Math.random() * 2,
            ease: "easeOut"
          }}
          className="absolute w-2 h-2 rounded-full"
          style={{ 
            backgroundColor: color,
            left: '50%',
            top: '50%',
            filter: 'blur(1px)'
          }}
        />
      ))}

      {/* Icon */}
      <div className="relative z-10 text-white drop-shadow-md">
        {icon}
      </div>

      {/* Glass Reflection */}
      <div className="absolute top-1 left-2 w-8 h-4 bg-white/20 rounded-full blur-[1px] rotate-[-25deg]" />
    </motion.button>
  );
};
