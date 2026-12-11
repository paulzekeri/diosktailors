import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { type ReactNode, useEffect, useState } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';

import { AppFrame } from '@/components/layout/AppFrame';
import { ToastProvider } from '@/components/ui/Toast';
import { AuthProvider, useAuth } from '@/features/auth/AuthProvider';
import { useBusinessSettings } from '@/features/settings/queries';
import { applyDocumentTheme, resolveThemeMode } from '@/theme';
import { AboutPage } from '@/pages/AboutPage';
import { DevGalleryPage } from '@/pages/DevGalleryPage';
import { EntryPage } from '@/pages/EntryPage';
import { AppGuardLayout } from '@/pages/app/AppGuardLayout';
import { ArchivedPage } from '@/pages/app/ArchivedPage';
import { CommunityDetailPage } from '@/pages/app/CommunityDetailPage';
import { CommunityPage } from '@/pages/app/CommunityPage';
import { DebtorsPage } from '@/pages/app/DebtorsPage';
import { IncomeTrackerPage } from '@/pages/app/IncomeTrackerPage';
import { NotificationsPage } from '@/pages/app/NotificationsPage';
import { PaywallPage } from '@/pages/app/PaywallPage';
import { StyleCatalogPage } from '@/pages/app/StyleCatalogPage';
import { SupportPage } from '@/pages/app/SupportPage';
import { TabsLayout } from '@/pages/app/TabsLayout';
import { TrashPage } from '@/pages/app/TrashPage';
import { CustomerProfilePage } from '@/pages/app/customers/CustomerProfilePage';
import { EditCustomerPage } from '@/pages/app/customers/EditCustomerPage';
import { NewCustomerPage } from '@/pages/app/customers/NewCustomerPage';
import { NewMeasurementPage } from '@/pages/app/customers/NewMeasurementPage';
import { NewProjectPage } from '@/pages/app/customers/NewProjectPage';
import { AttachmentsPage } from '@/pages/app/projects/AttachmentsPage';
import { EditProjectPage } from '@/pages/app/projects/EditProjectPage';
import { ProjectDetailPage } from '@/pages/app/projects/ProjectDetailPage';
import { BusinessSettingsPage } from '@/pages/app/settings/BusinessSettingsPage';
import { CategoriesPage } from '@/pages/app/settings/CategoriesPage';
import { CategoryEditorPage } from '@/pages/app/settings/CategoryEditorPage';
import { DangerZonePage } from '@/pages/app/settings/DangerZonePage';
import { ExportDataPage } from '@/pages/app/settings/ExportDataPage';
import { PreferencesPage } from '@/pages/app/settings/PreferencesPage';
import { ReferralSettingsPage } from '@/pages/app/settings/ReferralSettingsPage';
import { SettingsPage } from '@/pages/app/settings/SettingsPage';
import { StaffAccountsPage } from '@/pages/app/settings/StaffAccountsPage';
import { SubscriptionPage } from '@/pages/app/settings/SubscriptionPage';
import { WhatsAppTemplatesPage } from '@/pages/app/settings/WhatsAppTemplatesPage';
import { CustomersPage } from '@/pages/app/tabs/CustomersPage';
import { DuePage } from '@/pages/app/tabs/DuePage';
import { HomePage } from '@/pages/app/tabs/HomePage';
import { MorePage } from '@/pages/app/tabs/MorePage';
import { ProjectsPage } from '@/pages/app/tabs/ProjectsPage';
import { ForgotPasswordPage } from '@/pages/auth/ForgotPasswordPage';
import { LoginPage } from '@/pages/auth/LoginPage';
import { RegisterPage } from '@/pages/auth/RegisterPage';
import { ResetPasswordPage } from '@/pages/auth/ResetPasswordPage';
import { BusinessOnboardingPage } from '@/pages/onboarding/BusinessOnboardingPage';
import { DoneOnboardingPage } from '@/pages/onboarding/DoneOnboardingPage';
import { OnboardingLayout } from '@/pages/onboarding/OnboardingLayout';
import { ReferralOnboardingPage } from '@/pages/onboarding/ReferralOnboardingPage';
import { UnitsOnboardingPage } from '@/pages/onboarding/UnitsOnboardingPage';
import { WelcomePage } from '@/pages/onboarding/WelcomePage';
import { AdminLayout } from '@/pages/admin/AdminLayout';
import { AdminDashboardPage } from '@/pages/admin/AdminDashboardPage';
import { AdminTailorsPage } from '@/pages/admin/AdminTailorsPage';
import { AdminMarketersPage } from '@/pages/admin/AdminMarketersPage';
import { AdminCategoriesPage } from '@/pages/admin/AdminCategoriesPage';
import { AdminAdvertsPage } from '@/pages/admin/AdminAdvertsPage';
import { AdminSettingsPage } from '@/pages/admin/AdminSettingsPage';
import { AdminTeamPage } from '@/pages/admin/AdminTeamPage';
import { MarketerGuardLayout } from '@/pages/marketer/MarketerGuardLayout';
import { MarketerDashboardPage } from '@/pages/marketer/MarketerDashboardPage';

function AdminOnly({ children }: { children: ReactNode }) {
  const { session } = useAuth();
  if (session?.adminRole !== 'admin') {
    return <Navigate to="/admin" replace />;
  }
  return <>{children}</>;
}

function ThemeSync() {
  const { status, session } = useAuth();
  const enabled =
    status === 'signedIn' &&
    Boolean(session?.hasProfile) &&
    !session?.isAdmin &&
    session?.role !== 'marketer';
  const settings = useBusinessSettings({ enabled });

  useEffect(() => {
    if (!enabled || !settings.data) return;
    applyDocumentTheme(resolveThemeMode(settings.data.theme));
  }, [enabled, settings.data]);

  return null;
}

export function App() {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: { staleTime: 30_000, retry: 1, refetchOnWindowFocus: false },
        },
      }),
  );

  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <ThemeSync />
        <BrowserRouter>
          <AppFrame>
            <ToastProvider>
              <Routes>
                <Route path="/" element={<EntryPage />} />
                <Route path="/about" element={<AboutPage />} />
                <Route path="/login" element={<LoginPage />} />
                <Route path="/register" element={<RegisterPage />} />
                <Route path="/forgot-password" element={<ForgotPasswordPage />} />
                <Route path="/reset-password" element={<ResetPasswordPage />} />
                <Route path="/dev/gallery" element={<DevGalleryPage />} />

                <Route path="/admin" element={<AdminLayout />}>
                  <Route index element={<AdminDashboardPage />} />
                  <Route path="tailors" element={<AdminTailorsPage />} />
                  <Route path="marketers" element={<AdminMarketersPage />} />
                  <Route path="categories" element={<AdminOnly><AdminCategoriesPage /></AdminOnly>} />
                  <Route path="adverts" element={<AdminOnly><AdminAdvertsPage /></AdminOnly>} />
                  <Route path="team" element={<AdminOnly><AdminTeamPage /></AdminOnly>} />
                  <Route path="settings" element={<AdminOnly><AdminSettingsPage /></AdminOnly>} />
                </Route>

                <Route path="/marketer" element={<MarketerGuardLayout />}>
                  <Route index element={<MarketerDashboardPage />} />
                </Route>

                <Route path="/onboarding" element={<OnboardingLayout />}>
                  <Route index element={<Navigate to="/onboarding/welcome" replace />} />
                  <Route path="welcome" element={<WelcomePage />} />
                  <Route path="business" element={<BusinessOnboardingPage />} />
                  <Route path="units" element={<UnitsOnboardingPage />} />
                  <Route path="referral" element={<ReferralOnboardingPage />} />
                  <Route path="done" element={<DoneOnboardingPage />} />
                </Route>

                <Route element={<AppGuardLayout />}>
                  <Route element={<TabsLayout />}>
                    <Route path="/home" element={<HomePage />} />
                    <Route path="/customers" element={<CustomersPage />} />
                    <Route path="/projects" element={<ProjectsPage />} />
                    <Route path="/due" element={<DuePage />} />
                    <Route path="/more" element={<MorePage />} />
                  </Route>

                  <Route path="/customers/new" element={<NewCustomerPage />} />
                  <Route path="/customers/deleted" element={<Navigate to="/trash" replace />} />
                  <Route path="/customers/:id" element={<CustomerProfilePage />} />
                  <Route path="/customers/:id/edit" element={<EditCustomerPage />} />
                  <Route path="/customers/:id/measurements/new" element={<NewMeasurementPage />} />
                  <Route path="/customers/:id/projects/new" element={<NewProjectPage />} />

                  <Route path="/projects/:id" element={<ProjectDetailPage />} />
                  <Route path="/projects/:id/edit" element={<EditProjectPage />} />
                  <Route path="/projects/:id/attachments" element={<AttachmentsPage />} />

                  <Route path="/archived" element={<ArchivedPage />} />
                  <Route path="/catalog" element={<StyleCatalogPage />} />
                  <Route path="/community" element={<CommunityPage />} />
                  <Route path="/community/:id" element={<CommunityDetailPage />} />
                  <Route path="/debtors" element={<DebtorsPage />} />
                  <Route path="/income" element={<IncomeTrackerPage />} />
                  <Route path="/notifications" element={<NotificationsPage />} />
                  <Route path="/paywall" element={<PaywallPage />} />
                  <Route path="/support" element={<SupportPage />} />
                  <Route path="/trash" element={<TrashPage />} />

                  <Route path="/settings" element={<SettingsPage />} />
                  <Route path="/settings/business" element={<BusinessSettingsPage />} />
                  <Route path="/settings/categories" element={<CategoriesPage />} />
                  <Route path="/settings/categories/:id" element={<CategoryEditorPage />} />
                  <Route path="/settings/whatsapp-templates" element={<WhatsAppTemplatesPage />} />
                  <Route path="/settings/preferences" element={<PreferencesPage />} />
                  <Route path="/settings/subscription" element={<SubscriptionPage />} />
                  <Route path="/settings/staff" element={<StaffAccountsPage />} />
                  <Route path="/settings/referral" element={<ReferralSettingsPage />} />
                  <Route path="/settings/export" element={<ExportDataPage />} />
                  <Route path="/settings/danger" element={<DangerZonePage />} />
                </Route>

                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
            </ToastProvider>
          </AppFrame>
        </BrowserRouter>
      </AuthProvider>
    </QueryClientProvider>
  );
}
export default App;
