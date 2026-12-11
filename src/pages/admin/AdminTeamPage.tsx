import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Navigate } from 'react-router-dom';

import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { SkeletonList } from '@/components/ui/Skeleton';
import { TextField } from '@/components/ui/TextField';
import { useToast } from '@/components/ui/Toast';
import { repo, toRepositoryError } from '@/data';
import { adminKeys } from '@/data/queryKeys';
import type { AdminRole, AdminUser } from '@/data/types';
import { useAuth } from '@/features/auth/AuthProvider';
import { formatLongDate } from '@/lib/date';
import { colors, radius, spacing } from '@/theme';

const ROLE_OPTIONS: ReadonlyArray<{
  role: AdminRole;
  title: string;
  description: string;
}> = [
  {
    role: 'support',
    title: 'Support Staff',
    description:
      'Assists tailors & marketers: view studios, reset tailor passwords, extend/update subscriptions, view payout queue, and chat on WhatsApp.',
  },
  {
    role: 'admin',
    title: 'System Admin',
    description:
      'Full control: Paystack marketer payouts, DOIK POINT adjustments, pricing/system configuration, categories, adverts, and managing other Admin & Support users.',
  },
];

export function AdminTeamPage() {
  const { session } = useAuth();
  const isFullAdmin = session?.adminRole === 'admin';
  const queryClient = useQueryClient();
  const toast = useToast();

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [role, setRole] = useState<AdminRole>('support');
  const [whatsappNumber, setWhatsappNumber] = useState('');
  const [roleTitle, setRoleTitle] = useState('');
  const [showOnSupport, setShowOnSupport] = useState(true);

  const [editingUserId, setEditingUserId] = useState<string | null>(null);
  const [editWhatsapp, setEditWhatsapp] = useState('');
  const [editTitle, setEditTitle] = useState('');
  const [editShowOnSupport, setEditShowOnSupport] = useState(true);

  const teamQuery = useQuery({
    queryKey: adminKeys.adminUsers(),
    queryFn: () => repo.admin.listAdminUsers(),
    enabled: isFullAdmin,
  });

  const createMutation = useMutation({
    mutationFn: () =>
      repo.admin.createAdminUser({
        fullName,
        email,
        password,
        role,
        whatsappNumber: whatsappNumber.trim() || undefined,
        roleTitle: roleTitle.trim() || (role === 'support' ? 'Support Specialist' : 'System Admin'),
        showOnSupport,
      }),
    onSuccess: (created) => {
      void queryClient.invalidateQueries({ queryKey: adminKeys.adminUsers() });
      setFullName('');
      setEmail('');
      setPassword('');
      setRole('support');
      setWhatsappNumber('');
      setRoleTitle('');
      setShowOnSupport(true);
      toast.show({
        message: `${created.fullName} added as ${created.role === 'admin' ? 'System Admin' : 'Support Staff'}`,
        tone: 'success',
      });
    },
    onError: (err) => {
      const mapped = toRepositoryError(err);
      toast.show({
        message: mapped.message || 'Could not create team account',
        tone: 'danger',
      });
    },
  });

  const updateAdminUserMutation = useMutation({
    mutationFn: ({ id, patch }: { id: string; patch: Partial<AdminUser> }) =>
      repo.admin.updateAdminUser(id, patch),
    onSuccess: (updated) => {
      void queryClient.invalidateQueries({ queryKey: adminKeys.adminUsers() });
      setEditingUserId(null);
      toast.show({ message: `Updated ${updated.fullName}`, tone: 'success' });
    },
    onError: (err) => {
      const mapped = toRepositoryError(err);
      toast.show({ message: mapped.message || 'Could not update details', tone: 'danger' });
    },
  });

  const updateRoleMutation = useMutation({
    mutationFn: ({ id, nextRole }: { id: string; nextRole: AdminRole }) =>
      repo.admin.updateAdminUserRole(id, nextRole),
    onSuccess: (updated) => {
      void queryClient.invalidateQueries({ queryKey: adminKeys.adminUsers() });
      toast.show({
        message: `${updated.fullName} is now ${updated.role === 'admin' ? 'System Admin' : 'Support Staff'}`,
        tone: 'success',
      });
    },
    onError: (err) => {
      const mapped = toRepositoryError(err);
      toast.show({ message: mapped.message || 'Could not change role', tone: 'danger' });
    },
  });

  const toggleActiveMutation = useMutation({
    mutationFn: ({ id, active }: { id: string; active: boolean }) =>
      repo.admin.toggleAdminUserActive(id, active),
    onSuccess: (updated) => {
      void queryClient.invalidateQueries({ queryKey: adminKeys.adminUsers() });
      toast.show({
        message: updated.active ? `${updated.fullName} restored` : `${updated.fullName} paused`,
        tone: 'default',
      });
    },
    onError: (err) => {
      const mapped = toRepositoryError(err);
      toast.show({ message: mapped.message || 'Could not update status', tone: 'danger' });
    },
  });

  const removeMutation = useMutation({
    mutationFn: (id: string) => repo.admin.removeAdminUser(id),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: adminKeys.adminUsers() });
      toast.show({ message: 'Team account removed', tone: 'default' });
    },
    onError: (err) => {
      const mapped = toRepositoryError(err);
      toast.show({ message: mapped.message || 'Could not remove account', tone: 'danger' });
    },
  });

  if (!isFullAdmin) {
    return <Navigate to="/admin" replace />;
  }

  const users = teamQuery.data ?? [];

  function handleCreate() {
    if (!fullName.trim()) {
      toast.show({ message: 'Please enter a full name', tone: 'danger' });
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      toast.show({ message: 'Please enter a valid email address', tone: 'danger' });
      return;
    }
    if (password.length < 6) {
      toast.show({ message: 'Password must be at least 6 characters', tone: 'danger' });
      return;
    }
    createMutation.mutate();
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: spacing.lg }}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: spacing.xxs }}>
        <AppText variant="h1">Admin &amp; Support Team</AppText>
        <AppText variant="body" color={colors.inkMuted}>
          Create system admins or support staff, set their WhatsApp phone numbers, and toggle whether they appear on the Support page for tailors.
        </AppText>
      </div>

      {/* Create Admin or Support Account */}
      <Card style={{ gap: spacing.md }}>
        <AppText variant="h3">Add Admin or Support User</AppText>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
            gap: spacing.md,
          }}
        >
          <TextField
            label="Full Name"
            value={fullName}
            onChangeText={setFullName}
            placeholder="e.g. Chinedu Support"
            autoCapitalize="words"
          />
          <TextField
            label="Email Address"
            value={email}
            onChangeText={setEmail}
            placeholder="team@dioks.app"
            autoCapitalize="none"
            keyboardType="email-address"
          />
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
            gap: spacing.md,
          }}
        >
          <TextField
            label="WhatsApp Phone Number"
            value={whatsappNumber}
            onChangeText={setWhatsappNumber}
            placeholder="+2348031234567"
            keyboardType="phone-pad"
          />
          <TextField
            label="Role / Custom Title"
            value={roleTitle}
            onChangeText={setRoleTitle}
            placeholder="e.g. Senior Support Agent"
          />
        </div>

        <TextField
          label="Initial Password"
          value={password}
          onChangeText={setPassword}
          placeholder="Minimum 6 characters"
          secureTextEntry={!showPassword}
          rightSlot={
            <button
              type="button"
              onClick={() => setShowPassword((v) => !v)}
              style={{
                minHeight: 44,
                minWidth: 44,
                background: 'none',
                border: 'none',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'flex-end',
                padding: 0,
              }}
            >
              <AppText variant="caption" weight="semiBold" color={colors.primary}>
                {showPassword ? 'Hide' : 'Show'}
              </AppText>
            </button>
          }
        />

        <div style={{ display: 'flex', flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
          <input
            type="checkbox"
            id="showOnSupportCreate"
            checked={showOnSupport}
            onChange={(e) => setShowOnSupport(e.target.checked)}
            style={{ width: 18, height: 18, cursor: 'pointer' }}
          />
          <label htmlFor="showOnSupportCreate" style={{ cursor: 'pointer' }}>
            <AppText variant="body" weight="medium">
              Show on Tailor Support page for WhatsApp chat
            </AppText>
          </label>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: spacing.xs }}>
          <AppText variant="label">Role &amp; Permissions</AppText>
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
              gap: spacing.sm,
            }}
          >
            {ROLE_OPTIONS.map((opt) => {
              const selected = role === opt.role;
              return (
                <button
                  key={opt.role}
                  type="button"
                  onClick={() => setRole(opt.role)}
                  style={{
                    textAlign: 'left',
                    padding: spacing.md,
                    borderRadius: radius.md,
                    backgroundColor: selected ? colors.primaryTint : colors.surfaceMuted,
                    border: `1.5px solid ${selected ? colors.primary : colors.border}`,
                    cursor: 'pointer',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 4,
                  }}
                >
                  <AppText
                    variant="label"
                    weight="bold"
                    color={selected ? colors.primaryDeep : colors.ink}
                  >
                    {opt.title}
                  </AppText>
                  <AppText variant="caption" color={colors.inkMuted}>
                    {opt.description}
                  </AppText>
                </button>
              );
            })}
          </div>
        </div>

        <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
          <Button
            label={role === 'admin' ? 'Create Admin User' : 'Create Support User'}
            fullWidth={false}
            loading={createMutation.isPending}
            onPress={handleCreate}
          />
        </div>
      </Card>

      {/* Operator Roster */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: spacing.sm }}>
        <AppText variant="h2">Team Accounts ({users.length})</AppText>

        {teamQuery.isLoading ? (
          <SkeletonList rows={2} />
        ) : users.length === 0 ? (
          <Card style={{ padding: spacing.lg, textAlign: 'center' }}>
            <AppText variant="body" color={colors.inkMuted}>
              No admin or support users configured.
            </AppText>
          </Card>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: spacing.sm }}>
            {users.map((member) => {
              const isSelf = session?.userId === member.userId;
              const locked = Boolean(member.isPrimary) || isSelf;
              const isAdminRole = member.role === 'admin';
              const isEditing = editingUserId === member.id;

              return (
                <Card key={member.id} style={{ gap: spacing.sm }}>
                  <div
                    style={{
                      display: 'flex',
                      flexDirection: 'row',
                      alignItems: 'flex-start',
                      justifyContent: 'space-between',
                      gap: spacing.md,
                      flexWrap: 'wrap',
                    }}
                  >
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                      <div style={{ display: 'flex', flexDirection: 'row', alignItems: 'center', gap: spacing.xs, flexWrap: 'wrap' }}>
                        <AppText variant="h3">{member.fullName}</AppText>
                        {member.isPrimary ? (
                          <AppText variant="caption" weight="semiBold" color={colors.primary}>
                            · Primary Owner
                          </AppText>
                        ) : isSelf ? (
                          <AppText variant="caption" weight="semiBold" color={colors.primary}>
                            · You
                          </AppText>
                        ) : null}
                      </div>
                      <AppText variant="caption" color={colors.inkMuted}>
                        {member.email} · {member.roleTitle || (isAdminRole ? 'System Admin' : 'Support Staff')} ·{' '}
                        {member.whatsappNumber || 'No WhatsApp'} · {member.showOnSupport ? 'Shown on Support' : 'Hidden on Support'}
                      </AppText>
                      <AppText variant="caption" color={colors.inkSubtle}>
                        Added {formatLongDate(member.createdAt)}
                      </AppText>
                    </div>

                    <AppText
                      variant="caption"
                      weight="bold"
                      color={!member.active ? colors.danger : isAdminRole ? colors.primaryDeep : colors.info}
                    >
                      {!member.active ? 'PAUSED' : isAdminRole ? 'ADMIN' : 'SUPPORT'}
                    </AppText>
                  </div>

                  {isEditing ? (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: spacing.sm, paddingTop: spacing.xs }}>
                      <TextField
                        label="WhatsApp Number"
                        value={editWhatsapp}
                        onChangeText={setEditWhatsapp}
                        placeholder="+2348031234567"
                      />
                      <TextField
                        label="Role / Custom Title"
                        value={editTitle}
                        onChangeText={setEditTitle}
                        placeholder="e.g. Senior Support Agent"
                      />
                      <div style={{ display: 'flex', flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
                        <input
                          type="checkbox"
                          id={`showSup_${member.id}`}
                          checked={editShowOnSupport}
                          onChange={(e) => setEditShowOnSupport(e.target.checked)}
                        />
                        <label htmlFor={`showSup_${member.id}`} style={{ cursor: 'pointer' }}>
                          <AppText variant="caption" weight="medium">
                            Show on Tailor Support page for WhatsApp chat
                          </AppText>
                        </label>
                      </div>
                      <div style={{ display: 'flex', gap: spacing.xs }}>
                        <Button
                          label="Save Changes"
                          variant="primary"
                          fullWidth={false}
                          onPress={() =>
                            updateAdminUserMutation.mutate({
                              id: member.id,
                              patch: {
                                whatsappNumber: editWhatsapp.trim() || undefined,
                                roleTitle: editTitle.trim() || undefined,
                                showOnSupport: editShowOnSupport,
                              },
                            })
                          }
                        />
                        <Button
                          label="Cancel"
                          variant="ghost"
                          fullWidth={false}
                          onPress={() => setEditingUserId(null)}
                        />
                      </div>
                    </div>
                  ) : (
                    <div style={{ display: 'flex', flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs }}>
                      <Button
                        label="Edit Support Details"
                        variant="secondary"
                        fullWidth={false}
                        onPress={() => {
                          setEditingUserId(member.id);
                          setEditWhatsapp(member.whatsappNumber ?? '');
                          setEditTitle(member.roleTitle ?? '');
                          setEditShowOnSupport(member.showOnSupport ?? true);
                        }}
                      />
                      {!locked ? (
                        <>
                          <Button
                            label={isAdminRole ? 'Switch to Support' : 'Promote to Admin'}
                            variant="secondary"
                            fullWidth={false}
                            disabled={updateRoleMutation.isPending}
                            onPress={() =>
                              updateRoleMutation.mutate({
                                id: member.id,
                                nextRole: isAdminRole ? 'support' : 'admin',
                              })
                            }
                          />
                          <Button
                            label={member.active ? 'Pause Access' : 'Restore Access'}
                            variant="secondary"
                            fullWidth={false}
                            disabled={toggleActiveMutation.isPending}
                            onPress={() =>
                              toggleActiveMutation.mutate({
                                id: member.id,
                                active: !member.active,
                              })
                            }
                          />
                          <Button
                            label="Remove"
                            variant="ghost"
                            fullWidth={false}
                            disabled={removeMutation.isPending}
                            onPress={() => removeMutation.mutate(member.id)}
                          />
                        </>
                      ) : null}
                    </div>
                  )}
                </Card>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
