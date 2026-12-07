import { useEffect, useState } from 'react';

import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Sheet } from '@/components/ui/Sheet';
import { TextField } from '@/components/ui/TextField';
import type { Category, CategoryMeasurement } from '@/data';
import { buildMeasurementShareMessage } from '@/features/measurements/share';
import { useBusiness } from '@/features/settings/queries';
import { useWhatsAppTemplates } from '@/features/whatsapp/queries';
import { formatShortDate } from '@/lib/date';
import { openExternalUrl } from '@/lib/navigation';
import { toE164, whatsappUrl } from '@/lib/phone';
import { colors, spacing } from '@/theme';

type Props = {
  visible: boolean;
  onClose: () => void;
  customerName: string;
  category: Category | null;
  measurement: CategoryMeasurement | null;
  /** Pre-filled number — the customer's WhatsApp, or a colleague's if they changed it. */
  defaultPhone?: string;
};

export function ShareMeasurementsSheet({
  visible,
  onClose,
  customerName,
  category,
  measurement,
  defaultPhone = '',
}: Props) {
  const business = useBusiness();
  const templates = useWhatsAppTemplates();
  const [phone, setPhone] = useState(defaultPhone);
  const [error, setError] = useState<string | undefined>();

  useEffect(() => {
    if (visible) {
      setPhone(defaultPhone);
      setError(undefined);
    }
  }, [visible, defaultPhone]);

  const template = templates.data?.find((entry) => entry.key === 'measurement_share');
  const message =
    category && measurement && template
      ? buildMeasurementShareMessage({
          body: template.body,
          customerName,
          category,
          measurement,
          businessName: business.data?.businessName ?? '',
          dateLabel: formatShortDate(measurement.updatedAt),
        })
      : '';

  function send() {
    const normalized = toE164(phone);
    if (!normalized) {
      setError('Enter a phone number, e.g. 0803 123 4567');
      return;
    }

    const url = whatsappUrl(normalized, message);
    if (!url) {
      setError('That number cannot be opened in WhatsApp');
      return;
    }

    setError(undefined);
    openExternalUrl(url);
    onClose();
  }

  const canShare = Boolean(category && measurement && message);

  return (
    <Sheet
      visible={visible}
      onClose={onClose}
      title="Share measurements"
      subtitle={category ? `${customerName} · ${category.name}` : customerName}
      footer={
        <div style={{ display: 'flex', flexDirection: 'column', gap: spacing.sm }}>
          <Button
            label="Send on WhatsApp"
            variant="whatsapp"
            onPress={send}
            disabled={!canShare}
          />
          <Button label="Cancel" variant="secondary" onPress={onClose} />
        </div>
      }
    >
      <Card tone="muted" style={{ gap: spacing.xs }}>
        <AppText variant="body" style={{ whiteSpace: 'pre-wrap' }}>
          {message || 'Nothing to share yet.'}
        </AppText>
      </Card>

      <TextField
        label="Send to"
        value={phone}
        onChangeText={(next) => {
          setPhone(next);
          setError(undefined);
        }}
        placeholder="0803 123 4567"
        keyboardType="phone-pad"
        error={error}
      />
      <AppText variant="caption" color={colors.inkSubtle}>
        Change the number to send it to a colleague — they do not need this app.
      </AppText>

      {!measurement ? (
        <AppText variant="caption" color={colors.danger}>
          Take this garment&apos;s measurements first.
        </AppText>
      ) : null}
    </Sheet>
  );
}
