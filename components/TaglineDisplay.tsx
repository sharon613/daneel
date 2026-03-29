'use client';

import { motion } from 'framer-motion';

interface TaglineDisplayProps {
  text: string;
}

export default function TaglineDisplay({ text }: TaglineDisplayProps) {
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 1, ease: 'easeOut' }}
      style={{
        textAlign: 'center',
        padding: '1.5rem 2rem',
        maxWidth: '720px',
        width: '100%',
      }}
    >
      <motion.p
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.8, delay: 0.2 }}
        style={{
          fontSize: 'clamp(1.5rem, 4vw, 2.5rem)',
          fontWeight: 300,
          letterSpacing: '-0.02em',
          lineHeight: 1.3,
          color: '#FFFFFF',
          textShadow: '0 0 40px rgba(18, 181, 200, 0.3)',
        }}
      >
        {text}
      </motion.p>
      <motion.div
        initial={{ scaleX: 0 }}
        animate={{ scaleX: 1 }}
        transition={{ duration: 0.8, delay: 0.6 }}
        style={{
          height: '1px',
          background: 'linear-gradient(90deg, transparent, #0A7E8C, transparent)',
          marginTop: '1rem',
        }}
      />
    </motion.div>
  );
}
