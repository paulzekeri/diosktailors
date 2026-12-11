import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';

import { Screen } from '@/components/layout/Screen';
import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { SettingsSection, type SettingsRow } from '@/components/ui/SettingsSection';
import { MessageCircleIcon, SparklesIcon } from '@/components/ui/icons';
import { repo } from '@/data';
import { useBusiness } from '@/features/settings/queries';
import { goBack, openExternalUrl } from '@/lib/navigation';
import { whatsappUrl } from '@/lib/phone';
import { colors, layout, spacing } from '@/theme';

const FAQ: ReadonlyArray<{ q: string; a: string }> = [
  {
    q: 'How do I measure a customer?',
    a: 'Open the customer, tap Measure, and pick the garment. The form shows only that garment’s fields, and saving again corrects the same record.',
  },
  {
    q: 'Where did my old measurements go?',
    a: 'Nothing was deleted. Numbers recorded before measurements became per-garment are filed under Custom / Other on the customer.',
  },
  {
    q: 'Can I send a measurement to another tailor?',
    a: 'Yes. Tap Share on any measured garment and change the number to theirs — they do not need this app.',
  },
  {
    q: 'What happens when my plan expires?',
    a: 'You keep reading everything and nothing is deleted. Renewing restores editing immediately.',
  },
];

export function SupportPage() {
  const navigate = useNavigate();
  const configQuery = useQuery({
    queryKey: ['system-config'],
    queryFn: () => repo.system.getConfig(),
  });
  const supportQuery = useQuery({
    queryKey: ['support-contacts'],
    queryFn: () => repo.system.listSupportContacts(),
  });

  const supportContacts = supportQuery.data ?? [];
  const defaultWhatsapp = configQuery.data?.supportWhatsAppNumber || '+2348031234567';

  function chatWith(number?: string) {
    const url = whatsappUrl(number || defaultWhatsapp, 'Hello DIOKS support,');
    if (url) openExternalUrl(url);
  }

  const rows: SettingsRow[] = [
    {
      key: 'whatsapp',
      label: 'Chat on WhatsApp (DIOKS Desk)',
      hint: 'A support person replies during working hours',
      icon: <MessageCircleIcon size={20} color={colors.whatsappDeep} />,
      onPress: () => chatWith(defaultWhatsapp),
    },
    {
      key: 'chat',
      label: 'In-app chat',
      hint: 'Needs the backend — planned for V3',
      icon: <SparklesIcon size={20} color={colors.inkSubtle} />,
      value: 'Coming soon',
      disabled: true,
    },
  ];

  return (
    <Screen contentStyle={{ paddingTop: spacing.md, gap: spacing.lg }}>
      <button
        type="button"
        aria-label="Back"
        onClick={() => goBack(navigate, '/more')}
        style={{
          minHeight: layout.touchTarget,
          display: 'inline-flex',
          alignItems: 'center',
          alignSelf: 'flex-start',
          background: 'none',
          border: 'none',
          padding: 0,
          cursor: 'pointer',
        }}
      >
        <AppText variant="label" weight="semiBold" color={colors.primary}>
          ← More
        </AppText>
      </button>

      <div style={{ display: 'flex', flexDirection: 'column', gap: spacing.xs }}>
        <AppText variant="h1">Support</AppText>
        <AppText variant="body" color={colors.inkMuted}>
          Quick answers first; WhatsApp when they are not enough.
        </AppText>
      </div>

      {supportContacts.length > 0 ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: spacing.sm }}>
          <AppText variant="h3">Chat with Support Team</AppText>
          {supportContacts.map((contact) => (
            <Card key={contact.id} style={{ gap: spacing.sm }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: spacing.md }}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                  <AppText variant="h3">{contact.fullName}</AppText>
                  <AppText variant="caption" color={colors.primaryDeep} weight="semiBold">
                    {contact.roleTitle || 'Support Specialist'}
                  </AppText>
                  <AppText variant="caption" color={colors.inkMuted}>
                    {contact.whatsappNumber || defaultWhatsapp}
                  </AppText>
                </div>
                <Button
                  label="Chat on WhatsApp"
                  variant="whatsapp"
                  fullWidth={false}
                  onPress={() => chatWith(contact.whatsappNumber)}
                />
              </div>
            </Card>
          ))}
        </div>
      ) : (
        <Button label="Chat on WhatsApp" variant="whatsapp" onPress={() => chatWith(defaultWhatsapp)} />
      )}

      <SettingsSection title="Support Channels" rows={rows} />

      <SettingsSection
        title="Common questions"
        rows={FAQ.map((entry) => ({
          key: entry.q,
          label: entry.q,
          hint: entry.a,
        }))}
      />
    </Screen>
  );
}
