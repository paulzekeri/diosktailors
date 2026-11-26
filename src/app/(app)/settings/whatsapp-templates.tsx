import { Stack, useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { PaywallNotice } from '@/components/ui/PaywallNotice';
import { Sheet } from '@/components/ui/Sheet';
import { SkeletonList } from '@/components/ui/Skeleton';
import { TextField } from '@/components/ui/TextField';
import { useToast } from '@/components/ui/Toast';
import { Wash } from '@/components/ui/Wash';
import {
  DEFAULT_WHATSAPP_TEMPLATES,
  WHATSAPP_TOKENS,
  WHATSAPP_TOKEN_HELP,
  repositoryErrorCopy,
  toRepositoryError,
  type WhatsAppTemplate,
  type WhatsAppToken,
} from '@/data';
import { useReadOnly } from '@/features/subscription/queries';
import { useBusiness } from '@/features/settings/queries';
import { useSaveWhatsAppTemplate, useWhatsAppTemplates } from '@/features/whatsapp/queries';
import { previewMessage, validateTemplateBody } from '@/features/whatsapp/templates';
import { goBack } from '@/lib/navigation';
import { colors, layout, radius, spacing } from '@/theme';

/**
 * Screen 35 — the six messages, editable with tokens and a live preview.
 *
 * The preview renders the sample customer so a tailor sees the sentence they
 * will actually send. `validateTemplateBody` blocks typos like `{{nickname}}`
 * instead of letting them reach a customer.
 */
export default function WhatsAppTemplatesScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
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
    <View style={styles.page}>
      <Stack.Screen options={{ animation: 'slide_from_right' }} />
      <Wash variant="screen" />
      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingTop: insets.top + spacing.md, paddingBottom: spacing.xxl + insets.bottom },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Back to settings"
          onPress={() => goBack(router, '/settings')}
          hitSlop={10}
          style={styles.back}
        >
          <AppText variant="label" weight="semiBold" color={colors.primary}>
            ← Settings
          </AppText>
        </Pressable>

        <View style={styles.header}>
          <AppText variant="h1">WhatsApp messages</AppText>
          <AppText variant="body" color={colors.inkMuted}>
            Tap a message to edit it. Tap a token to add it — DIOKS fills it in when you send.
          </AppText>
        </View>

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
          <View style={styles.list}>
            {list.map((template) => (
              <Card
                key={template.id}
                style={styles.row}
                onPress={() => open(template)}
                accessibilityLabel={`Edit the ${template.label} message`}
              >
                <View style={styles.copy}>
                  <AppText variant="label">{template.label}</AppText>
                  <AppText variant="caption" color={colors.inkMuted}>
                    {DEFAULT_WHATSAPP_TEMPLATES.find((item) => item.key === template.key)?.description}
                  </AppText>
                  <AppText variant="caption" color={colors.inkSubtle} numberOfLines={2}>
                    {template.body}
                  </AppText>
                </View>
                <AppText variant="caption" weight="semiBold" color={colors.primary}>
                  Edit
                </AppText>
              </Card>
            ))}
          </View>
        )}
      </ScrollView>

      <Sheet
        visible={editing !== null}
        onClose={() => setEditing(null)}
        title={editing?.label ?? ''}
        subtitle="Your words — tokens are filled in when you send."
        dismissable={!save.isPending}
        footer={
          <>
            <Button label="Save message" onPress={saveDraft} loading={save.isPending} />
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Restore the default wording"
              onPress={() => {
                const original = DEFAULT_WHATSAPP_TEMPLATES.find((item) => item.key === editing?.key);
                if (original) {
                  setDraft(original.body);
                  setError(undefined);
                }
              }}
              style={styles.restore}
            >
              <AppText variant="label" color={colors.inkMuted} center>
                Restore default wording
              </AppText>
            </Pressable>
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
          textAlignVertical="top"
        />

        <View style={styles.tokens}>
          {WHATSAPP_TOKENS.map((token) => (
            <Pressable
              key={token}
              accessibilityRole="button"
              accessibilityLabel={`Add the ${token} token`}
              accessibilityHint={WHATSAPP_TOKEN_HELP[token]}
              onPress={() => insertToken(token)}
              style={styles.token}
            >
              <AppText variant="caption" weight="semiBold" color={colors.primary}>
                {`{{${token}}}`}
              </AppText>
            </Pressable>
          ))}
        </View>

        <Card tone="brand" style={styles.preview}>
          <AppText variant="micro" color={colors.primary}>
            Preview
          </AppText>
          <AppText variant="body">{previewMessage(draft)}</AppText>
          <AppText variant="caption" color={colors.inkSubtle}>
            {`Samples — Bola · Wedding gown · 12 Dec · ${business.data?.businessName ?? 'your business'}`}
          </AppText>
        </Card>
      </Sheet>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.canvas },
  content: { paddingHorizontal: layout.gutter, gap: spacing.lg },
  back: { minHeight: layout.touchTarget, justifyContent: 'center', alignSelf: 'flex-start' },
  header: { gap: spacing.xxs },
  list: { gap: spacing.sm },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, minHeight: layout.rowHeight },
  copy: { flex: 1, gap: spacing.xxs },
  restore: { minHeight: layout.touchTarget, alignItems: 'center', justifyContent: 'center' },
  tokens: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs },
  token: {
    minHeight: 36,
    paddingHorizontal: spacing.md,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.full,
    borderWidth: 1,
    borderColor: colors.primarySoft,
    backgroundColor: colors.primaryTint,
  },
  preview: { gap: spacing.xs },
});
