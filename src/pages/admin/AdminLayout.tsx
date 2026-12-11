import { Navigate, Outlet, useNavigate, useLocation } from 'react-router-dom';
import { Screen } from '@/components/layout/Screen';
import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { colors, radius, spacing, layout } from '@/theme';
import { useAuth } from '@/features/auth/AuthProvider';

export function AdminLayout() {
  const navigate = useNavigate();
  const location = useLocation();
  const { status, session, signOut } = useAuth();

  if (status === 'loading') return null;
  if (status === 'signedOut' || !session) return <Navigate to="/login" replace />;
  if (session.role === 'marketer') return <Navigate to="/marketer" replace />;
  if (!session.isAdmin) return <Navigate to="/home" replace />;

  const isFullAdmin = session.adminRole === 'admin';

  const tabs = [
    { label: 'Overview', path: '/admin' },
    { label: 'Tailors', path: '/admin/tailors' },
    { label: 'Marketers', path: '/admin/marketers' },
    ...(isFullAdmin
      ? [
          { label: 'Categories', path: '/admin/categories' },
          { label: 'Adverts', path: '/admin/adverts' },
          { label: 'Team', path: '/admin/team' },
          { label: 'Settings', path: '/admin/settings' },
        ]
      : []),
  ];

  async function handleSignOut() {
    await signOut();
    navigate('/login', { replace: true });
  }

  return (
    <Screen contentStyle={{ paddingTop: spacing.md, gap: spacing.lg }} bottomPadding={spacing.xxl}>
      <div style={{ display: 'flex', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.md }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: spacing.xxs }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: spacing.xs }}>
            <span style={{ fontSize: 20 }}>🛡️</span>
            <AppText variant="h2" color={colors.primaryDeep}>
              {isFullAdmin ? 'DIOKS System Admin' : 'DIOKS Support Desk'}
            </AppText>
          </div>
          <AppText variant="caption" color={colors.inkMuted}>
            {isFullAdmin
              ? 'Backend Management & Configuration Portal'
              : 'Tailor & Marketer Support Desk · View-only financials'}
          </AppText>
        </div>
        <Button label="Sign out" variant="secondary" onPress={() => void handleSignOut()} />
      </div>

      {/* Admin Tab Navigation */}
      <div
        style={{
          display: 'flex',
          flexDirection: 'row',
          gap: spacing.xs,
          borderBottom: `1px solid ${colors.border}`,
          paddingBottom: spacing.sm,
          overflowX: 'auto',
        }}
      >
        {tabs.map((tab) => {
          const active =
            tab.path === '/admin'
              ? location.pathname === '/admin'
              : location.pathname.startsWith(tab.path);
          return (
            <button
              key={tab.path}
              type="button"
              onClick={() => navigate(tab.path)}
              style={{
                minHeight: layout.touchTarget,
                paddingLeft: spacing.md,
                paddingRight: spacing.md,
                borderRadius: radius.md,
                backgroundColor: active ? colors.primaryTint : 'transparent',
                border: active ? `1px solid ${colors.primarySoft}` : '1px solid transparent',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                whiteSpace: 'nowrap',
                flexShrink: 0,
              }}
            >
              <AppText
                variant="label"
                weight={active ? 'bold' : 'semiBold'}
                color={active ? colors.primaryDeep : colors.inkMuted}
              >
                {tab.label}
              </AppText>
            </button>
          );
        })}
      </div>

      <Outlet />
    </Screen>
  );
}
