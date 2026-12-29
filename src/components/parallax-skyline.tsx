'use client';

import Image from 'next/image';
import { useRef } from 'react';
import { motion, useReducedMotion, useScroll, useTransform } from 'framer-motion';

/**
 * Nairobi skyline header image that drifts on scroll; static when the user
 * prefers reduced motion.
 * @param imageUrl - image to show (from the aboutSkylineImage setting), with
 *   the bundled skyline photo as the fallback.
 */
export function ParallaxSkyline({ imageUrl = '/nairobi-skyline.jpg' }: { imageUrl?: string } = {}) {
  const ref = useRef<HTMLDivElement>(null);
  const reduceMotion = useReducedMotion();
  const { scrollYProgress } = useScroll({
    target: ref,
    // Full range while the header picture is on screen: from the moment its
    // top reaches the viewport top until its bottom leaves the viewport top.
    offset: ['start start', 'end start'],
  });
  const y = useTransform(scrollYProgress, [0, 1], ['-14%', '14%']);

  return (
    <div
      ref={ref}
      className="relative h-52 w-full overflow-hidden sm:h-72 md:h-auto md:min-h-[12rem] md:flex-1"
    >
      {/* Taller than the frame so the translate never exposes an edge. */}
      <motion.div
        style={reduceMotion ? undefined : { y }}
        className="absolute inset-x-0 -top-[25%] h-[150%]"
      >
        <Image
          src={imageUrl}
          alt="Nairobi skyline with the Kenyatta International Convention Centre"
          fill
          priority
          sizes="100vw"
          className="object-cover"
        />
      </motion.div>
      <span className="absolute bottom-3 right-3 rounded bg-black/55 px-2 py-0.5 text-[11px] text-white">
        Nairobi skyline · Kenny Murgor / Unsplash
      </span>
    </div>
  );
}
