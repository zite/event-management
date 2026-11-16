import { BellRinging, ChatCircleText } from '@phosphor-icons/react';
import { motion } from 'framer-motion';
import { useEffect, useState } from 'react';
import { Button, PageHeader, pageEnter } from '@project/shared/ui';
import { FeedbackRequestDialog, ReminderDialog } from './BroadcastDialogs';
import { Composer, type DraftSeed } from './Composer';
import { History } from './History';
import { MessageSheet } from './MessageSheet';
import { useMessages, type MessageRow } from './queries';

export function MessagesPage() {
  const q = useMessages();
  const [reminderOpen, setReminderOpen] = useState(false);
  const [feedbackOpen, setFeedbackOpen] = useState(false);
  const [selected, setSelected] = useState<MessageRow | null>(null);
  const [freshId, setFreshId] = useState<string | null>(null);
  const [seed, setSeed] = useState<DraftSeed | null>(null);

  useEffect(() => {
    if (!freshId) return;
    const t = setTimeout(() => setFreshId(null), 2400);
    return () => clearTimeout(t);
  }, [freshId]);

  const reuse = (m: MessageRow) => {
    setSeed({ subject: m.subject, body: m.body, nonce: Date.now() });
    setSelected(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <motion.div variants={pageEnter} initial="hidden" animate="show" className="pb-16">
      <PageHeader
        title="Messages"
        description="Email attendees, speakers and sponsors"
        actions={
          <>
            <Button variant="secondary" icon={<BellRinging size={18} />} onClick={() => setReminderOpen(true)}>
              Send reminder now
            </Button>
            <Button variant="secondary" icon={<ChatCircleText size={18} />} onClick={() => setFeedbackOpen(true)}>
              Request feedback
            </Button>
          </>
        }
      />

      <div className="grid items-start gap-6 lg:grid-cols-12">
        <div className="min-w-0 lg:col-span-7">
          <Composer tickets={q.data?.tickets ?? []} seed={seed} onSent={setFreshId} />
        </div>
        <div className="min-w-0 lg:sticky lg:top-[84px] lg:col-span-5">
          <History
            messages={q.data?.messages}
            isPending={q.isPending}
            error={q.isError ? q.error : null}
            onRetry={() => q.refetch()}
            freshId={freshId}
            onOpen={setSelected}
          />
        </div>
      </div>

      <MessageSheet message={selected} onClose={() => setSelected(null)} onReuse={reuse} />
      <ReminderDialog open={reminderOpen} onOpenChange={setReminderOpen} />
      <FeedbackRequestDialog open={feedbackOpen} onOpenChange={setFeedbackOpen} />
    </motion.div>
  );
}
