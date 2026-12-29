import { ParallaxSkyline } from '@/components/parallax-skyline';
import { AboutStory } from '@/components/about-story';
import { ScrollReveal } from '@/components/scroll-reveal';

const values = [
  {
    title: 'Innovative Solutions',
    description:
      'We follow new tools and methods, and apply them where they make a real difference to your business.',
  },
  {
    title: 'Collaborative Partnerships',
    description:
      'We work as part of your team — sharing progress early and agreeing every step together.',
  },
  {
    title: 'Proven Expertise',
    description:
      'Our team brings a proven record and deep industry experience to every project.',
  },
];

/**
 * About page body: mission/vision sections, the parallax skyline and the story
 * block with the founder's message.
 * @param founderName - founder name from settings, or null to hide the quote.
 * @param founderMessage - founder quote from settings, or null to hide the quote.
 * @param founderImage - founder photo URL from settings, or null to hide it.
 * @param aboutSkylineImage - about header image (aboutSkylineImage setting).
 * @param aboutWhyImage - "Why choose us" image (aboutWhyImage setting).
 */
export function AboutContent({
  founderName,
  founderMessage,
  founderImage,
  aboutSkylineImage,
  aboutWhyImage,
}: {
  founderName: string | null;
  founderMessage: string | null;
  founderImage: string | null;
  aboutSkylineImage?: string | null;
  aboutWhyImage?: string | null;
}) {
  return (
    <div className="bg-background text-foreground">
      <section
        data-about-section
        className="border-b border-border md:flex md:min-h-[calc(100svh-4rem)] md:flex-col"
      >
        <ParallaxSkyline imageUrl={aboutSkylineImage ?? undefined} />
        <div className="container mx-auto max-w-5xl px-4 py-10 lg:py-12">
          <h1 className="sr-only">About us</h1>
          <ScrollReveal className="grid gap-10 md:grid-cols-2">
            <div className="border-l-2 border-primary pl-6">
              <h2 className="font-headline text-lg font-bold sm:text-xl">
                Our mission
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                We build digital products and systems that are practical,
                effective and aligned with each client&apos;s goals — working
                closely with you from first idea through to support.
              </p>
            </div>
            <div className="border-l-2 border-primary pl-6">
              <h2 className="font-headline text-lg font-bold sm:text-xl">
                Our vision
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                To be the leading technology partner for businesses in Africa
                competing in a digital-first market, where software fits the way
                the business actually works.
              </p>
            </div>
          </ScrollReveal>
        </div>
      </section>

      <AboutStory
        values={values}
        founderName={founderName}
        founderMessage={founderMessage}
        founderImage={founderImage}
        whyImageUrl={aboutWhyImage ?? undefined}
      />
    </div>
  );
}
