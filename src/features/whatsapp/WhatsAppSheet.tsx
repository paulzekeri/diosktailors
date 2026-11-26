import { useRouter } from 'expo-router';
import { Linking, Pressable, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Sheet } from '@/components/ui/Sheet';
import { useToast } from '@/components/ui/Toast';
import type { DueItem } from '@/features/due/engine';
import { useBusiness } from '@/features/settings/queries';
import { colors, layout, spacing } from '@/theme';

import { useWhatsAppTemplates } from './queries';
import { composeWhatsAppMessage, templateKeyForKind, whatsappLinkFor } from './send';

const KIND_LABEL: Record<DueItem['kind'], string> = {
  delivery: 'Delivery',
  follow_up: 'Ready for pickup',
  birthday: 'Birthday',
  anniversary: 'Anniversary',
};

type Props = {
  /** The item to message; `null` closes the sheet. */
  item: DueItem | null;
  onClose: () => void;
};

/**
 * Sending a WhatsApp message, previewed first.
 *
 * The text comes from the business's saved template for this kind, with the
 * customer's first name, the job and the date filled in. "Send" opens `wa.me`,
 * so the message leaves from the tailor's own number and replies land there.
 */
export function WhatsAppSheet({ item, onClose }: Props) {
  const router = useRouter();
  const toast = useToast();
  const business = useBusiness();
  const templates = useWhatsAppTemplates();

  const businessName = business.data?.businessName ?? '';
  const template = item ? templates.data?.find((entry) => entry.key === templateKeyForKind(item.kind)) : undefined;
  const message = item && template ? composeWhatsAppMessage(template.body, item, businessName) : '';

  function send() {
    if (!item || !template) return;

    const link = whatsappLinkFor(item, template.body, businessName);
    if (!link) {
      toast.show({ message: 'That customer has no usable phone number.', tone: 'danger', duration: 6000 });
      return;
    }

    void Linking.openURL(link);
    onClose();
  }

  const subtitle = item ? [item.customerName, item.projectName ?? KIND_LABEL[item.kind]].join(' · ') : '';

  return (
    <Sheet
      visible={item !== null}
      onClose={onClose}
      title={template?.label ?? 'WhatsApp message'}
      subtitle={subtitle}
      footer={
        <View style={styles.footer}>
          <Button
            label="Send on WhatsApp"
            variant="whatsapp"
            onPress={send}
            disabled={!template || !message}
          />
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Edit this message template"
            onPress={() => {
              onClose();
              router.push('/settings/whatsapp-templates');
            }}
            style={styles.edit}
          >
            <AppText variant="label" color={colors.inkMuted} center>
              Edit this message
            </AppText>
          </Pressable>
        </View>
      }
    >
      <Card tone="muted" style={styles.preview}>
        <AppText variant="body">{message || 'Loading your message…'}</AppText>
      </Card>
      <AppText variant="caption" color={colors.inkSubtle}>
        Opens WhatsApp with this text already written. It comes from your own number, so the customer replies to you.
      </AppText>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  footer: { gap: spacing.sm },
  edit: { minHeight: layout.touchTarget, alignItems: 'center', justifyContent: 'center' },
  preview: { gap: spacing.xs },
});
