import { useState } from 'react';
import { useNavigate } from 'react-router-dom';

import { Screen } from '@/components/layout/Screen';
import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { ReadOnlyBanner } from '@/components/ui/ReadOnlyBanner';
import { SkeletonList } from '@/components/ui/Skeleton';
import { TextField } from '@/components/ui/TextField';
import { useToast } from '@/components/ui/Toast';
import { UpgradePromptCard } from '@/components/ui/UpgradePromptCard';
import { repositoryErrorCopy, toRepositoryError, type StaffMember, type StaffRole } from '@/data';
import { useAuth } from '@/features/auth/AuthProvider';
import { validateEmail, validatePassword } from '@/features/auth/validation';
import {
  PLAN_NAMES,
  STAFF_ROLE_META,
  maxStaffSeatsForPlan,
  planSupportsStaff,
  staffRoleCanAccessSettingsArea,
} from '@/features/plans/entitlements';
import {
  useCreateStaffMember,
  useRemoveStaffMember,
  useStaffMembers,
  useToggleStaffActive,
  useUpdateStaffRole,
} from '@/features/staff/queries';
import { usePlanKey, useReadOnly } from '@/features/subscription/queries';
import { useSystemConfig } from '@/features/system/queries';
import { goBack } from '@/lib/navigation';
import { colors, fontFamily, layout, radius, spacing } from '@/theme';

const ROLE_OPTIONS: StaffRole[] = ['tailor', 'supervisor', 'secretary', 'owner'];

export function StaffAccountsPage() {
  const navigate = useNavigate();
  const toast = useToast();
  const { session } = useAuth();
  const planKey = usePlanKey();
  const readOnly = useReadOnly();
  const sysConfig = useSystemConfig();

  const canManageStaff = staffRoleCanAccessSettingsArea('staff', session?.staffRole);
  const supportsStaff = planSupportsStaff(planKey, sysConfig.data);

  const staffQuery = useStaffMembers(canManageStaff && supportsStaff);
  const createStaff = useCreateStaffMember();
  const updateRole = useUpdateStaffRole();
  const toggleActive = useToggleStaffActive();
  const removeStaff = useRemoveStaffMember();

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<StaffRole>('tailor');
  const [formError, setFormError] = useState<string | null>(null);
  const [confirmRemove, setConfirmRemove] = useState<StaffMember | null>(null);

  if (!canManageStaff) {
    return (
      <UpgradePromptCard
        roleRestricted
        title="Owner access required"
        description="Only the studio owner can invite staff, assign permissions, or remove team logins."
        backTo="/settings"
        backLabel="← Settings"
      />
    );
  }

  if (!supportsStaff) {
    return (
      <UpgradePromptCard
        requiredPlan="premium"
        title="Team accounts unlock on Premium & Premium Pro"
        description="Add up to 3 staff accounts on Premium (Secretary, Operations Manager / Supervisor, or Tailor) or up to 9 staff accounts on Premium Pro so everyone sees only what they need."
        extraNote="On Basic and Standard, you can still share any job's measurements on WhatsApp directly with external tailors."
        backTo="/settings"
        backLabel="← Settings"
      />
    );
  }

  const staff = staffQuery.data ?? [];
  const maxSeats = maxStaffSeatsForPlan(planKey, sysConfig.data);
  const activeSeats = staff.filter((s) => s.active).length;

  function handleAddStaff() {
    setFormError(null);
    if (fullName.trim().length < 2) {
      setFormError('Enter the team member name.');
      return;
    }
    const emailErr = validateEmail(email);
    if (emailErr) {
      setFormError(emailErr);
      return;
    }
    const pwdErr = validatePassword(password);
    if (pwdErr) {
      setFormError(pwdErr);
      return;
    }

    createStaff.mutate(
      {
        fullName: fullName.trim(),
        email: email.trim(),
        phoneNumber: phoneNumber.trim() || undefined,
        password,
        role,
      },
      {
        onSuccess: (created) => {
          setFullName('');
          setEmail('');
          setPhoneNumber('');
          setPassword('');
          setRole('tailor');
          toast.show({
            message: `${created.fullName} added as ${STAFF_ROLE_META[created.role].badge}`,
            tone: 'success',
          });
        },
        onError: (err) => {
          setFormError(
            err instanceof Error
              ? err.message
              : repositoryErrorCopy[toRepositoryError(err).code],
          );
        },
      },
    );
  }

  return (
    <Screen contentStyle={{ paddingTop: spacing.md, gap: spacing.lg }} bottomPadding={spacing.xxl}>
      <button
        type="button"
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
        <AppText variant="h1">Staff &amp; team accounts</AppText>
        <AppText variant="body" color={colors.inkMuted}>
          Give tailors and front-desk staff their own login with role-based permissions.
        </AppText>
      </div>

      {readOnly ? <ReadOnlyBanner onRenew={() => navigate('/settings/subscription')} /> : null}

      <Card tone="brand" style={{ gap: spacing.xs }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <AppText variant="label" weight="semiBold">
            {PLAN_NAMES[planKey]} team seats
          </AppText>
          <AppText variant="label" weight="bold" tabular color={colors.primary}>
            {activeSeats} / {maxSeats} active
          </AppText>
        </div>
        <AppText variant="caption" color={colors.inkMuted}>
          {STAFF_ROLE_META.tailor.badge}: {STAFF_ROLE_META.tailor.summary}
        </AppText>
        <AppText variant="caption" color={colors.inkMuted}>
          {STAFF_ROLE_META.supervisor.badge}: {STAFF_ROLE_META.supervisor.summary}
        </AppText>
        <AppText variant="caption" color={colors.inkMuted}>
          {STAFF_ROLE_META.secretary.badge}: {STAFF_ROLE_META.secretary.summary}
        </AppText>
        {planKey === 'premium' && activeSeats >= maxSeats ? (
          <AppText variant="caption" weight="semiBold" color={colors.primaryDeep}>
            Need more than {maxSeats} seats? Upgrade to Premium Pro (₦15,000/yr) for up to 9 team users.
          </AppText>
        ) : null}
      </Card>

      {/* Add staff member form */}
      <Card style={{ gap: spacing.md }}>
        <AppText variant="h3">Add team member</AppText>
        <TextField
          label="Full name"
          value={fullName}
          onChangeText={setFullName}
          placeholder="e.g. Musa Ibrahim"
          editable={!readOnly}
        />
        <TextField
          label="Login email"
          value={email}
          onChangeText={setEmail}
          placeholder="musa@yourstudio.com"
          keyboardType="email-address"
          autoCapitalize="none"
          editable={!readOnly}
        />
        <TextField
          label="WhatsApp / phone (optional)"
          value={phoneNumber}
          onChangeText={setPhoneNumber}
          placeholder="0803 123 4567"
          keyboardType="phone-pad"
          editable={!readOnly}
        />
        <TextField
          label="Initial password"
          value={password}
          onChangeText={setPassword}
          placeholder="At least 8 characters"
          secureTextEntry
          editable={!readOnly}
        />

        <div style={{ display: 'flex', flexDirection: 'column', gap: spacing.xs }}>
          <AppText variant="label" color={colors.inkMuted}>
            Permission role
          </AppText>
          <div style={{ display: 'flex', flexDirection: 'column', gap: spacing.xs }}>
            {ROLE_OPTIONS.map((opt) => {
              const active = role === opt;
              const meta = STAFF_ROLE_META[opt];
              return (
                <button
                  key={opt}
                  type="button"
                  disabled={readOnly}
                  onClick={() => setRole(opt)}
                  style={{
                    padding: spacing.sm + 2,
                    borderRadius: radius.sm,
                    border: `${active ? 1.5 : 1}px solid ${active ? colors.primary : colors.border}`,
                    backgroundColor: active ? colors.primaryTint : colors.surfaceWell,
                    textAlign: 'left',
                    cursor: readOnly ? 'not-allowed' : 'pointer',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 2,
                  }}
                >
                  <AppText variant="label" weight="semiBold" color={active ? colors.primaryDeep : colors.ink}>
                    {meta.label}
                  </AppText>
                  <AppText variant="caption" color={colors.inkMuted}>
                    {meta.summary}
                  </AppText>
                </button>
              );
            })}
          </div>
        </div>

        {formError ? (
          <AppText variant="caption" color={colors.danger} aria-live="polite">
            {formError}
          </AppText>
        ) : null}

        <Button
          label="Create staff account"
          onPress={handleAddStaff}
          loading={createStaff.isPending}
          disabled={readOnly || activeSeats >= maxSeats}
        />
      </Card>

      {/* Existing team list */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: spacing.sm }}>
        <AppText variant="h3">Team logins ({staff.length})</AppText>
        {staffQuery.isLoading ? (
          <SkeletonList rows={2} />
        ) : staff.length === 0 ? (
          <Card>
            <AppText variant="body" color={colors.inkMuted}>
              No staff accounts added yet. Add a tailor or secretary above to assign jobs in-app.
            </AppText>
          </Card>
        ) : (
          staff.map((member) => (
            <Card key={member.id} style={{ gap: spacing.sm, opacity: member.active ? 1 : 0.72 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: spacing.sm }}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                  <AppText variant="label" weight="semiBold">
                    {member.fullName}
                  </AppText>
                  <AppText variant="caption" color={colors.inkMuted}>
                    {member.email}
                    {member.phoneNumber ? ` · ${member.phoneNumber}` : ''}
                  </AppText>
                  <AppText
                    variant="caption"
                    weight="semiBold"
                    color={member.active ? colors.success : colors.warning}
                  >
                    {member.active ? `${STAFF_ROLE_META[member.role].badge} · Active` : 'Access paused'}
                  </AppText>
                </div>

                <select
                  aria-label={`Change role for ${member.fullName}`}
                  value={member.role}
                  disabled={readOnly || updateRole.isPending}
                  onChange={(e) =>
                    updateRole.mutate(
                      { staffId: member.id, role: e.target.value as StaffRole },
                      {
                        onSuccess: () =>
                          toast.show({ message: `Updated ${member.fullName}'s role`, tone: 'success' }),
                      },
                    )
                  }
                  style={{
                    minHeight: 38,
                    borderRadius: radius.sm,
                    border: `1px solid ${colors.borderStrong}`,
                    backgroundColor: colors.surfaceWell,
                    color: colors.ink,
                    fontFamily: fontFamily.regular,
                    fontSize: 13,
                    paddingLeft: spacing.sm,
                    paddingRight: spacing.sm,
                  }}
                >
                  {ROLE_OPTIONS.map((opt) => (
                    <option key={opt} value={opt}>
                      {STAFF_ROLE_META[opt].badge}
                    </option>
                  ))}
                </select>
              </div>

              <div style={{ display: 'flex', gap: spacing.sm }}>
                <Button
                  label={member.active ? 'Pause access' : 'Resume access'}
                  variant="secondary"
                  disabled={readOnly || toggleActive.isPending}
                  onPress={() =>
                    toggleActive.mutate(
                      { staffId: member.id, active: !member.active },
                      {
                        onSuccess: () =>
                          toast.show({
                            message: member.active ? 'Access paused' : 'Access resumed',
                            tone: 'default',
                          }),
                      },
                    )
                  }
                />
                <Button
                  label="Remove"
                  variant="ghost"
                  disabled={readOnly}
                  onPress={() => setConfirmRemove(member)}
                />
              </div>
            </Card>
          ))
        )}
      </div>

      <ConfirmDialog
        visible={Boolean(confirmRemove)}
        title={`Remove ${confirmRemove?.fullName ?? 'staff'}?`}
        message="They will no longer be able to sign in to your studio. Jobs previously assigned to them stay intact."
        confirmLabel="Remove account"
        destructive
        loading={removeStaff.isPending}
        onCancel={() => setConfirmRemove(null)}
        onConfirm={() => {
          if (!confirmRemove) return;
          removeStaff.mutate(confirmRemove.id, {
            onSuccess: () => {
              toast.show({ message: 'Staff account removed', tone: 'success' });
              setConfirmRemove(null);
            },
          });
        }}
      />
    </Screen>
  );
}
