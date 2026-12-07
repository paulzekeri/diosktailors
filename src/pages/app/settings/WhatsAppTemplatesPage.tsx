import { useState } from 'react';
import { useNavigate } from 'react-router-dom';

import { Screen } from '@/components/layout/Screen';
import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { PaywallNotice } from '@/components/ui/PaywallNotice';
import { Sheet } from '@/components/ui/Sheet';
import { SkeletonList } from '@/components/ui/Skeleton';
import { TextField } from '@/components/ui/TextField';
import { useToast } from '@/components/ui/Toast';
import { ChevronRightIcon } from '@/components/ui/icons';
import {
  DEFAULT_WHATSAPP_TEMPLATES,
  WHATSAPP_TOKENS,
  WHATSAPP_TOKEN_HELP,
  repositoryErrorCopy,
  toRepositoryError,
  type WhatsAppTemplate,
  type WhatsAppToken,
} from '@/data';
import { useBusiness } from '@/features/settings/queries';
import { useReadOnly } from '@/features/subscription/queries';
import { useSaveWhatsAppTemplate, useWhatsAppTemplates } from '@/features/whatsapp/queries';
import { previewMessage, validateTemplateBody } from '@/features/whatsapp/templates';
import { goBack } from '@/lib/navigation';
import { colors, layout, radius, spacing } from '@/theme';

export function WhatsAppTemplatesPage() {
  const navigate = useNavigate();
  const toast = useToast();

  const readOnly = useReadOnly();
  const business = useBusiness();
  const templates = useWhatsAppTemplates();
  const save = useSaveWhatsAppTemplate();

  const [editing, setEditing] = useState<WhatsAppTemplate | null>(null);
  const [draft, setDraft] = useState('');
  const [error, setError] = useState<string | undefined>(undefined);

  if (readOnly) return <PaywallNotice backTo="/settings" />;

  function open(template: WhatsAppTemplate) {
    setEditing(template);
    setDraft(template.body);
    setError(undefined);
  }

  function insertToken(token: WhatsAppToken) {
    setDraft((current) => {
      const trimmed = current.replace(/\s+$/, '');
      return `${trimmed}${trimmed.length > 0 ? ' ' : ''}{{${token}}}`;
    });
    setError(undefined);
  }

  function saveDraft() {
    if (!editing) return;
    const invalid = validateTemplateBody(draft);
    if (invalid) {
      setError(invalid);
      return;
    }
    save.mutate(
      { ...editing, body: draft.trim() },
      {
        onSuccess: (saved) => {
          setEditing(null);
          toast.show({ message: `${saved.label} message saved`, tone: 'success' });
        },
        onError: (caught) =>
          toast.show({
            message: repositoryErrorCopy[toRepositoryError(caught).code],
            tone: 'danger',
            duration: 6000,
          }),
      },
    );
  }

  const list = templates.data ?? [];

  return (
    <div style={{ position: 'relative', flex: 1, height: '100%', display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
      <Screen contentStyle={{ paddingTop: spacing.md, gap: spacing.lg }} bottomPadding={spacing.xxl}>
        <button
          type="button"
          aria-label="Back to settings"
          onClick={() => goBack(navigate, '/settings')}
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
            ← Settings
          </AppText>
        </button>

        <div style={{ display: 'flex', flexDirection: 'column', gap: spacing.xxs }}>
          <AppText variant="h1">WhatsApp messages</AppText>
          <AppText variant="body" color={colors.inkMuted}>
            Tap a message to edit it. Tap a token to add it — DIOKS fills it in when you send.
          </AppText>
        </div>

        {templates.isLoading ? (
          <SkeletonList rows={3} />
        ) : templates.isError ? (
          <EmptyState
            tone="error"
            title="Could not load your messages"
            description={repositoryErrorCopy[toRepositoryError(templates.error).code]}
            actionLabel="Try again"
            onAction={() => void templates.refetch()}
          />
        ) : list.length === 0 ? (
          <EmptyState
            title="No messages yet"
            description="The six standard messages are created with your business profile."
          />
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: spacing.sm }}>
            {list.map((template) => (
              <Card
                key={template.id}
                style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md, minHeight: layout.rowHeight }}
                onPress={() => open(template)}
                accessibilityLabel={`Edit the ${template.label} message`}
              >
                <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: spacing.xxs }}>
                  <AppText variant="label">{template.label}</AppText>
                  <AppText variant="caption" color={colors.inkMuted}>
                    {DEFAULT_WHATSAPP_TEMPLATES.find((item) => item.key === template.key)?.description}
                  </AppText>
                  <AppText variant="caption" color={colors.inkSubtle} numberOfLines={2}>
                    {template.body}
                  </AppText>
                </div>
                <ChevronRightIcon size={16} color={colors.inkSubtle} />
              </Card>
            ))}
          </div>
        )}
      </Screen>

      <Sheet
        visible={editing !== null}
        onClose={() => setEditing(null)}
        title={editing?.label ?? ''}
        subtitle="Your words — tokens are filled in when you send."
        dismissable={!save.isPending}
        footer={
          <>
            <Button label="Save message" onPress={saveDraft} loading={save.isPending} />
            <button
              type="button"
              aria-label="Restore the default wording"
              onClick={() => {
                const original = DEFAULT_WHATSAPP_TEMPLATES.find((item) => item.key === editing?.key);
                if (original) {
                  setDraft(original.body);
                  setError(undefined);
                }
              }}
              style={{
                minHeight: layout.touchTarget,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                width: '100%',
                background: 'none',
                border: 'none',
                cursor: 'pointer',
              }}
            >
              <AppText variant="label" color={colors.inkMuted} center>
                Restore default wording
              </AppText>
            </button>
          </>
        }
      >
        <TextField
          label="Message"
          value={draft}
          onChangeText={(text) => {
            setDraft(text);
            if (error) setError(undefined);
          }}
          error={error}
          helper={`${draft.trim().length} of 480 characters`}
          multiline
          numberOfLines={5}
          maxLength={480}
        />

        <div style={{ display: 'flex', flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs }}>
          {WHATSAPP_TOKENS.map((token) => (
            <button
              key={token}
              type="button"
              aria-label={`Add the ${token} token`}
              title={WHATSAPP_TOKEN_HELP[token]}
              onClick={() => insertToken(token)}
              style={{
                minHeight: 36,
                paddingLeft: spacing.md,
                paddingRight: spacing.md,
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                borderRadius: radius.full,
                border: `1px solid ${colors.primarySoft}`,
                backgroundColor: colors.primaryTint,
                cursor: 'pointer',
              }}
            >
              <AppText variant="caption" weight="semiBold" color={colors.primary}>
                {`{{${token}}}`}
              </AppText>
            </button>
          ))}
        </div>

        <Card tone="brand" style={{ gap: spacing.xs }}>
          <AppText variant="micro" color={colors.primary}>
            Preview
          </AppText>
          <AppText variant="body">{previewMessage(draft)}</AppText>
          <AppText variant="caption" color={colors.inkSubtle}>
            {`Samples — Bola · Wedding gown · 12 Dec · ${business.data?.businessName ?? 'your business'}`}
          </AppText>
        </Card>
      </Sheet>
    </div>
  );
}
