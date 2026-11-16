import { Microphone } from '@phosphor-icons/react';
import { EmptyState, ErrorState, Skeleton } from '@project/shared/ui';
import { Serif } from '../../components/Accent';
import { RevealItem, RevealList } from '../../components/Reveal';
import { Container, PageIntro } from '../../components/Section';
import { SpeakerCard } from '../../components/SpeakerCard';
import { useTitle } from '../../lib/useTitle';
import { useSite } from '../site/queries';

export function SpeakersPage() {
  useTitle('Speakers');
  const site = useSite();
  const speakers = site.data?.speakers;

  return (
    <>
      <PageIntro
        eyebrow="Speakers"
        title={
          <>
            The people on <Serif>stage</Serif>
          </>
        }
        description="Product leaders, designers and engineers who have shipped the work they’re here to talk about. Pick someone to see their sessions."
      />
      <Container className="pb-24">
        {site.isPending ? (
          <div className="grid grid-cols-2 gap-x-4 gap-y-10 sm:gap-x-6 md:grid-cols-3 lg:grid-cols-4">
            {Array.from({ length: 8 }).map((_, i) => (
              <div key={i}>
                <Skeleton className="aspect-[4/5] w-full rounded-2xl" />
                <Skeleton className="mt-4 h-5 w-2/3" />
                <Skeleton className="mt-2 h-4 w-1/2" />
              </div>
            ))}
          </div>
        ) : site.isError ? (
          <ErrorState title="Speakers didn’t load" error={site.error} onRetry={() => site.refetch()} />
        ) : !speakers?.length ? (
          <EmptyState icon={Microphone} title="Speakers are on their way" description="We’re confirming the lineup now. Check back soon, or register so you don’t miss out." />
        ) : (
          <RevealList className="grid grid-cols-2 gap-x-4 gap-y-10 sm:gap-x-6 md:grid-cols-3 lg:grid-cols-4">
            {speakers.map(s => (
              <RevealItem key={s.id}>
                <SpeakerCard speaker={s} />
              </RevealItem>
            ))}
          </RevealList>
        )}
      </Container>
    </>
  );
}
