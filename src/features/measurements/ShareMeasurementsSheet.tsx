import { Linking, StyleSheet, View } from 'react-native';
import { useState } from 'react';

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

/**
 * Sharing one garment's numbers (R2.2d). Reuses the P8 preview pattern: the tailor
 * sees the exact text before WhatsApp opens, and can send it to **any number** —
 * a colleague helping with 100 uniforms is not a customer record.
 */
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
    // A colleague's number is often typed fresh, so accept any Nigerian format.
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
    void Linking.openURL(url);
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
        <View style={styles.footer}>
          <Button
            label="Send on WhatsApp"
            variant="whatsapp"
            onPress={send}
            disabled={!canShare}
          />
          <Button label="Cancel" variant="secondary" onPress={onClose} />
        </View>
      }
    >
      <Card tone="muted" style={styles.preview}>
        <AppText variant="body">{message || 'Nothing to share yet.'}</AppText>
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

const styles = StyleSheet.create({
  footer: { gap: spacing.sm },
  preview: { gap: spacing.xs },
});
