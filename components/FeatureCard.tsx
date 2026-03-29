'use client';

import { motion } from 'framer-motion';

interface FeatureCardProps {
  title: string;
  description: string;
  index: number;
}

export default function FeatureCard({ title, description, index }: FeatureCardProps) {
  return (
    <motion.div
      initial={{ opacity: 0, x: -20, y: 10 }}
      animate={{ opacity: 1, x: 0, y: 0 }}
      transition={{ duration: 0.6, ease: 'easeOut', delay: index * 0.1 }}
      style={{
        background: 'rgba(30, 41, 59, 0.7)',
        border: '1px solid rgba(10, 126, 140, 0.25)',
        borderLeft: '3px solid #0A7E8C',
        borderRadius: '12px',
        padding: '1.25rem 1.5rem',
        maxWidth: '640px',
        width: '100%',
      }}
    >
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '0.5rem',
          marginBottom: '0.5rem',
        }}
      >
        <span
          style={{
            width: '6px',
            height: '6px',
            borderRadius: '50%',
            background: '#12B5C8',
            display: 'inline-block',
            boxShadow: '0 0 8px #12B5C8',
          }}
        />
        <h3
          style={{
            color: '#FFFFFF',
            fontSize: '0.95rem',
            fontWeight: 600,
          }}
        >
          {title}
        </h3>
      </div>
      <p
        style={{
          color: '#94A3B8',
          fontSize: '0.875rem',
          lineHeight: 1.6,
        }}
      >
        {description}
      </p>
    </motion.div>
  );
}
