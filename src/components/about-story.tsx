'use client';

import Image from 'next/image';
import { useRef } from 'react';
import {
  motion,
  useReducedMotion,
  useScroll,
  useTransform,
} from 'framer-motion';

type Value = { title: string; description: string };

/**
 * Renders the "Why choose us" values list and, when founder details exist, a
 * quote section whose opacity follows scroll (sticky unless reduced motion).
 * @param values - numbered value propositions to list.
 * @param founderName - founder name from settings, or null to skip the quote.
 * @param founderMessage - founder quote from settings, or null to skip the quote.
 * @param founderImage - founder photo URL from settings, shown below the name.
 */
export function AboutStory({
  values,
  founderName,
  founderMessage,
  founderImage,
}: {
  values: Value[];
  founderName: string | null;
  founderMessage: string | null;
  founderImage: string | null;
}) {
  const reduceMotion = useReducedMotion();
  const founderRef = useRef<HTMLDivElement>(null);

  const { scrollYProgress } = useScroll({
    target: founderRef,
    offset: ['start end', 'center center'],
  });
  const founderOpacity = useTransform(scrollYProgress, [0, 1], [0.6, 1]);

  const sticky = !reduceMotion;

  return (
    <>
      <div
        className={
          sticky
            ? 'relative z-0 min-h-[75vh] overflow-hidden border-b border-border'
            : 'relative overflow-hidden border-b border-border'
        }
      >
        <section
          className={
            sticky
              ? 'sticky top-16 text-secondary-foreground'
              : 'relative text-secondary-foreground'
          }
        >
          <div className="grid md:grid-cols-2">
            <div className="flex items-center bg-secondary px-6 py-12 text-secondary-foreground md:px-12">
              <div className="mx-auto w-full max-w-md">
                <h2 className="font-headline text-3xl font-extrabold tracking-tight sm:text-4xl">
                  Why choose us?
                </h2>
                <ul className="mt-7 space-y-5">
                  {values.map((value, index) => (
                    <li
                      key={value.title}
                      className="flex items-start gap-4 border-t border-secondary-foreground/15 pt-4"
                    >
                      <span className="font-headline text-sm font-bold leading-6 text-primary">
                        {String(index + 1).padStart(2, '0')}
                      </span>
                      <div>
                        <h3 className="font-headline text-lg font-bold leading-6 sm:text-xl">
                          {value.title}
                        </h3>
                        <p className="mt-1 text-sm leading-relaxed text-secondary-foreground/75">
                          {value.description}
                        </p>
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
            <div className="relative min-h-[260px] md:min-h-[75vh]">
              <Image
                src="/nairobi-westlands.jpg"
                alt="Westlands, Nairobi skyline"
                fill
                sizes="(max-width: 768px) 100vw, 50vw"
                className="object-cover"
              />
            </div>
          </div>
        </section>
      </div>

      {founderName && founderMessage && (
        <div ref={founderRef} className="relative z-10">
          <motion.section
            id="founder"
            style={reduceMotion ? undefined : { opacity: founderOpacity }}
            className="scroll-mt-16 border-b border-border bg-background text-foreground"
          >
            <div className="container mx-auto max-w-3xl px-4 py-16">
              <figure className="flex flex-col items-center text-center">
                <blockquote className="mt-8 font-headline text-2xl font-semibold leading-snug tracking-tight sm:text-3xl">
                  <span aria-hidden="true" className="text-primary">
                    &ldquo;
                  </span>
                  {founderMessage}
                  <span aria-hidden="true" className="text-primary">
                    &rdquo;
                  </span>
                </blockquote>
                <figcaption className="mt-8">
                  <div className="mx-auto h-px w-12 bg-primary" />
                  <h2 className="mt-4 font-headline text-base font-bold">
                    {founderName}
                  </h2>
                  <p className="text-sm text-muted-foreground">
                    Founder, The Nairobi Tech Creative
                  </p>
                  {founderImage && (
                    <Image
                      src={founderImage}
                      alt={founderName}
                      width={160}
                      height={160}
                      className="mx-auto mt-6 h-28 w-28 rounded-full object-cover ring-1 ring-border"
                    />
                  )}
                </figcaption>
              </figure>
            </div>
          </motion.section>
        </div>
      )}
    </>
  );
}
