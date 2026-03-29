'use client';

import { AnimatePresence, motion } from 'framer-motion';
import ManifestoSection from './ManifestoSection';
import FeatureCard from './FeatureCard';
import TaglineDisplay from './TaglineDisplay';

export type FeatureItem = {
  title: string;
  description: string;
};

export type CanvasState = {
  showManifesto: boolean;
  features: FeatureItem[];
  taglines: string[];
  mood: 'calm' | 'intense' | 'curious';
};

interface DynamicCanvasProps {
  state: CanvasState;
}

const moodGradients = {
  calm: 'radial-gradient(ellipse at 30% 20%, rgba(10, 126, 140, 0.08) 0%, transparent 60%), radial-gradient(ellipse at 70% 80%, rgba(18, 181, 200, 0.05) 0%, transparent 50%)',
  intense: 'radial-gradient(ellipse at 50% 30%, rgba(10, 126, 140, 0.18) 0%, transparent 60%), radial-gradient(ellipse at 80% 70%, rgba(18, 181, 200, 0.12) 0%, transparent 50%)',
  curious: 'radial-gradient(ellipse at 20% 60%, rgba(18, 181, 200, 0.12) 0%, transparent 50%), radial-gradient(ellipse at 80% 20%, rgba(10, 126, 140, 0.10) 0%, transparent 55%)',
};

export default function DynamicCanvas({ state }: DynamicCanvasProps) {
  const hasContent = state.showManifesto || state.features.length > 0 || state.taglines.length > 0;

  return (
    <motion.div
      animate={{ background: moodGradients[state.mood] }}
      transition={{ duration: 2, ease: 'easeInOut' }}
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: '1.5rem',
        padding: '2rem 1rem',
        minHeight: hasContent ? 'auto' : '0',
        width: '100%',
      }}
    >
      <AnimatePresence>
        {state.taglines.map((text, i) => (
          <TaglineDisplay key={`tagline-${i}`} text={text} />
        ))}

        {state.showManifesto && (
          <ManifestoSection key="manifesto" />
        )}

        {state.features.map((feature, i) => (
          <FeatureCard
            key={`feature-${feature.title}`}
            title={feature.title}
            description={feature.description}
            index={i}
          />
        ))}
      </AnimatePresence>
    </motion.div>
  );
}
