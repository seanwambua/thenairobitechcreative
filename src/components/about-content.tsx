import { ParallaxSkyline } from '@/components/parallax-skyline';
import { AboutStory } from '@/components/about-story';
import { ScrollReveal } from '@/components/scroll-reveal';

const values = [
  {
    title: 'Innovative Solutions',
    description:
      'We are driven by a relentless pursuit of innovation, constantly exploring new technologies and strategies to stay ahead of the curve.',
  },
  {
    title: 'Collaborative Partnerships',
    description:
      'We believe in the power of teamwork. We work closely with our clients, fostering a collaborative environment to achieve shared goals.',
  },
  {
    title: 'Proven Expertise',
    description:
      'Our team consists of industry experts with a proven track record of success. We bring a wealth of knowledge and experience to every project.',
  },
];

/**
 * About page body: mission/vision sections, the parallax skyline and the story
 * block with the founder's message.
 * @param founderName - founder name from settings, or null to hide the quote.
 * @param founderMessage - founder quote from settings, or null to hide the quote.
 */
export function AboutContent({
  founderName,
  founderMessage,
}: {
  founderName: string | null;
  founderMessage: string | null;
}) {
  return (
    <div className="bg-background text-foreground">
      <section className="border-b border-border">
        <ParallaxSkyline />
        <div className="container mx-auto max-w-5xl px-4 py-16 lg:py-20">
          <h1 className="font-headline text-3xl font-extrabold tracking-tight sm:text-4xl">
            The Nairobi Tech Creative
          </h1>
          <p className="mt-4 max-w-2xl text-lg text-muted-foreground">
            We help founders and SMEs turn their vision into working software.
          </p>

          <ScrollReveal className="mt-12 grid gap-10 md:grid-cols-2">
            <div className="border-l-2 border-primary pl-6">
              <h2 className="font-headline text-xl font-bold sm:text-2xl">
                Our mission
              </h2>
              <p className="mt-3 leading-relaxed text-muted-foreground">
                To empower businesses with transformative digital solutions that
                are not only effective but also aligned with their unique vision
                for success — built on transparency, collaboration and continuous
                optimisation.
              </p>
            </div>
            <div className="border-l-2 border-primary pl-6">
              <h2 className="font-headline text-xl font-bold sm:text-2xl">
                Our vision
              </h2>
              <p className="mt-3 leading-relaxed text-muted-foreground">
                To be the leading partner for businesses seeking to innovate and
                thrive in the digital-first world, where technology is a seamless
                extension of every business.
              </p>
            </div>
          </ScrollReveal>
        </div>
      </section>

      <AboutStory
        values={values}
        founderName={founderName}
        founderMessage={founderMessage}
      />
    </div>
  );
}
