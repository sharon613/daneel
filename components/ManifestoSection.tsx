'use client';

import { motion } from 'framer-motion';

export default function ManifestoSection() {
  return (
    <motion.section
      initial={{ opacity: 0, y: 30 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.8, ease: 'easeOut' }}
      style={{
        background: 'rgba(30, 41, 59, 0.6)',
        border: '1px solid rgba(10, 126, 140, 0.3)',
        borderRadius: '16px',
        padding: '2rem',
        maxWidth: '640px',
        width: '100%',
      }}
    >
      <motion.h2
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.3, duration: 0.6 }}
        style={{
          color: '#12B5C8',
          fontSize: '1.1rem',
          fontWeight: 600,
          letterSpacing: '0.15em',
          textTransform: 'uppercase',
          marginBottom: '1rem',
        }}
      >
        Manifesto
      </motion.h2>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.5, duration: 0.8 }}
        style={{
          color: '#94A3B8',
          lineHeight: 1.8,
          fontSize: '0.95rem',
        }}
      >
        <p style={{ marginBottom: '0.75rem' }}>
          We believe intelligence should feel like a conversation — not a command line.
        </p>
        <p style={{ marginBottom: '0.75rem' }}>
          Daneel exists at the intersection of thought and action. Where words become experience.
          Where your intent shapes the space around you.
        </p>
        <p>
          This is not a product. This is a presence.
        </p>
      </motion.div>
    </motion.section>
  );
}
