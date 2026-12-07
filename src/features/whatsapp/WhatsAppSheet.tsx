import { useNavigate } from 'react-router-dom';

import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Sheet } from '@/components/ui/Sheet';
import { useToast } from '@/components/ui/Toast';
import type { DueItem } from '@/features/due/engine';
import { useBusiness } from '@/features/settings/queries';
import { openExternalUrl } from '@/lib/navigation';
import { colors, layout, spacing } from '@/theme';

import { useWhatsAppTemplates } from './queries';
import { composeWhatsAppMessage, templateKeyForKind, whatsappLinkFor } from './send';

const KIND_LABEL: Record<DueItem['kind'], string> = {
  start: 'Scheduled start',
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
 */
export function WhatsAppSheet({ item, onClose }: Props) {
  const navigate = useNavigate();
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

    openExternalUrl(link);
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
        <div style={{ display: 'flex', flexDirection: 'column', gap: spacing.sm }}>
          <Button
            label="Send on WhatsApp"
            variant="whatsapp"
            onPress={send}
            disabled={!template || !message}
          />
          <button
            type="button"
            aria-label="Edit this message template"
            onClick={() => {
              onClose();
              navigate('/settings/whatsapp-templates');
            }}
            style={{
              minHeight: layout.touchTarget,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              background: 'none',
              border: 'none',
              cursor: 'pointer',
            }}
          >
            <AppText variant="label" color={colors.inkMuted} center>
              Edit this message
            </AppText>
          </button>
        </div>
      }
    >
      <Card tone="muted" style={{ gap: spacing.xs }}>
        <AppText variant="body" style={{ whiteSpace: 'pre-wrap' }}>
          {message || 'Loading your message…'}
        </AppText>
      </Card>
      <AppText variant="caption" color={colors.inkSubtle}>
        Opens WhatsApp with this text already written. It comes from your own number, so the customer replies to you.
      </AppText>
    </Sheet>
  );
}
