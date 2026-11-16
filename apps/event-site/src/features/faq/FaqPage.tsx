import { EnvelopeSimple } from '@phosphor-icons/react';
import { EVENT } from '@project/shared/event';
import { Serif } from '../../components/Accent';
import { Disclosure } from '../../components/Disclosure';
import { Reveal } from '../../components/Reveal';
import { Container, PageIntro } from '../../components/Section';
import { useTitle } from '../../lib/useTitle';

export function FaqPage() {
  useTitle('FAQ');
  return (
    <>
      <PageIntro
        eyebrow="FAQ"
        title={
          <>
            Questions, <Serif>answered</Serif>
          </>
        }
        description={`Everything people usually ask before ${EVENT.shortName}. If yours isn’t here, write to us.`}
      />
      <Container className="grid gap-12 pb-24 lg:grid-cols-12">
        <Reveal className="border-t border-line lg:col-span-8">
          {EVENT.faq.map((item, i) => (
            <Disclosure key={item.question} question={item.question} defaultOpen={i === 0}>
              {item.answer}
            </Disclosure>
          ))}
        </Reveal>
        <Reveal className="lg:col-span-4" delay={0.1}>
          <div className="rounded-2xl border border-line bg-card p-6 lg:sticky lg:top-24">
            <span className="grid size-10 place-items-center rounded-full bg-sunken text-ink-2">
              <EnvelopeSimple size={20} />
            </span>
            <h2 className="mt-4 font-display text-[22px] font-semibold tracking-[-0.02em] text-ink">Still wondering?</h2>
            <p className="mt-2 text-ui text-ink-2">A person on the team reads every message and usually replies within a day.</p>
            <a
              href={`mailto:${EVENT.organizer.email}`}
              className="mt-4 inline-block text-ui font-semibold text-accent underline-offset-4 hover:underline"
            >
              {EVENT.organizer.email}
            </a>
          </div>
        </Reveal>
      </Container>
    </>
  );
}
