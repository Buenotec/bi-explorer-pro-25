
import React, { useEffect, useState } from 'react';
import { motion, useMotionValue, useSpring, AnimatePresence } from 'framer-motion';
import { useApp } from '../App';

export const CustomCursor: React.FC = () => {
  const { config, isMobile } = useApp();
  const [isPointer, setIsPointer] = useState(false);
  const [isClicked, setIsClicked] = useState(false);
  const [particles, setParticles] = useState<{ id: number; x: number; y: number }[]>([]);

  const mouseX = useMotionValue(-100);
  const mouseY = useMotionValue(-100);

  // Smooth spring physics for the trailing orb
  const springConfig = { damping: 25, stiffness: 200 };
  const trailX = useSpring(mouseX, springConfig);
  const trailY = useSpring(mouseY, springConfig);

  useEffect(() => {
    if (isMobile) return;

    const handleMouseMove = (e: MouseEvent) => {
      mouseX.set(e.clientX);
      mouseY.set(e.clientY);

      const target = e.target as HTMLElement;
      setIsPointer(
        window.getComputedStyle(target).cursor === 'pointer' ||
        target.tagName === 'BUTTON' ||
        target.tagName === 'A' ||
        target.closest('button') !== null ||
        target.closest('a') !== null
      );
    };

    const handleMouseDown = (e: MouseEvent) => {
      setIsClicked(true);
      // Add particles on click
      const newParticles = Array.from({ length: 8 }).map((_, i) => ({
        id: Date.now() + i,
        x: e.clientX,
        y: e.clientY,
      }));
      setParticles(prev => [...prev, ...newParticles].slice(-24));
    };

    const handleMouseUp = () => setIsClicked(false);

    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mousedown', handleMouseDown);
    window.addEventListener('mouseup', handleMouseUp);

    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mousedown', handleMouseDown);
      window.removeEventListener('mouseup', handleMouseUp);
    };
  }, [isMobile, mouseX, mouseY]);

  if (isMobile) return null;

  return (
    <div className="fixed inset-0 pointer-events-none z-[9999] overflow-hidden">
      {/* Trailing Orb Aura - Following with delay */}
      <motion.div
        className="fixed rounded-full border-2 z-10"
        style={{
          x: trailX,
          y: trailY,
          translateX: '-50%',
          translateY: '-50%',
          width: isPointer ? 80 : 50,
          height: isPointer ? 80 : 50,
          borderColor: `${config.primaryColor}33`,
          backgroundColor: isClicked ? `${config.primaryColor}11` : 'transparent',
          scale: isClicked ? 0.9 : 1,
        }}
        animate={{
          rotate: 360,
        }}
        transition={{
          duration: 8,
          repeat: Infinity,
          ease: "linear"
        }}
      >
        {/* Inner Glow in the trail - Atmospheric effect */}
        <div 
          className="absolute inset-4 rounded-full blur-xl opacity-20 animate-pulse"
          style={{ backgroundColor: config.primaryColor }}
        />
        
        {/* Small orbiting particles inside the aura */}
        {[...Array(3)].map((_, i) => (
          <motion.div
            key={i}
            className="absolute w-1.5 h-1.5 rounded-full"
            style={{ backgroundColor: config.primaryColor, opacity: 0.4 }}
            animate={{
              rotate: 360,
              x: [15, 25, 15],
              y: [15, 5, 15],
            }}
            transition={{
              duration: 3 + i,
              repeat: Infinity,
              ease: "easeInOut"
            }}
          />
        ))}
      </motion.div>

      {/* Click Ripple Effect */}
      <AnimatePresence>
        {particles.map((p) => (
          <motion.div
            key={p.id}
            initial={{ x: p.x, y: p.y, scale: 0, opacity: 0.8 }}
            animate={{ 
              scale: 4,
              opacity: 0 
            }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.8, ease: "easeOut" }}
            className="fixed w-4 h-4 rounded-full border"
            style={{ 
              borderColor: config.primaryColor,
              translateX: '-50%',
              translateY: '-50%'
            }}
          />
        ))}
      </AnimatePresence>

      {/* Removed the style that hides the cursor to keep the system arrow */}
    </div>
  );
};
