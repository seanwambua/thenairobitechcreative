'use client';

import { motion, useReducedMotion } from 'framer-motion';

/**
 * Fades and lifts its children into view on first scroll, falling back to a
 * plain wrapper when the user prefers reduced motion.
 * @param children - content to reveal.
 * @param className - classes applied to the wrapper element.
 */
export function ScrollReveal({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  const reduceMotion = useReducedMotion();

  if (reduceMotion) {
    return <div className={className}>{children}</div>;
  }

  return (
    <motion.div
      className={className}
      initial={{ opacity: 0.55, y: 28 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.25 }}
      transition={{ duration: 0.5, ease: 'easeOut' }}
    >
      {children}
    </motion.div>
  );
}
