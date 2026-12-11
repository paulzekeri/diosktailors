import type { ReactNode } from 'react';
import { NavLink, Outlet } from 'react-router-dom';

import { CustomersIcon, DueIcon, HomeIcon, MenuIcon, ProjectsIcon } from '@/components/ui/icons';
import { fontFamily, fontWeights, layout, radius, shadows, tabBarTheme } from '@/theme';

function TabChip({ focused, children }: { focused: boolean; children: ReactNode }) {
  return (
    <span
      style={{
        minWidth: 46,
        height: 28,
        borderRadius: radius.full,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: focused ? tabBarTheme.activePill : 'transparent',
        transition: 'background-color 140ms ease',
      }}
    >
      {children}
    </span>
  );
}

const TABS = [
  {
    to: '/home',
    label: 'Home',
    icon: (color: string) => <HomeIcon color={color} size={22} />,
  },
  {
    to: '/customers',
    label: 'Customers',
    icon: (color: string) => <CustomersIcon color={color} size={22} />,
  },
  {
    to: '/projects',
    label: 'Projects',
    icon: (color: string) => <ProjectsIcon color={color} size={22} />,
  },
  {
    to: '/due',
    label: 'Due',
    icon: (color: string) => <DueIcon color={color} size={22} />,
  },
  {
    to: '/more',
    label: 'More',
    icon: (color: string) => <MenuIcon color={color} size={22} />,
  },
] as const;

export function TabsLayout() {
  return (
    <div
      style={{
        position: 'relative',
        flex: 1,
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        overflow: 'hidden',
      }}
    >
      <div style={{ flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
        <Outlet />
      </div>

      <nav
        aria-label="Main navigation"
        style={{
          position: 'relative',
          zIndex: 20,
          height: `calc(${layout.tabBarHeight}px + env(safe-area-inset-bottom, 0px))`,
          paddingTop: 4,
          paddingBottom: 'max(env(safe-area-inset-bottom, 0px), 6px)',
          backgroundColor: tabBarTheme.background,
          borderTop: `1px solid ${tabBarTheme.border}`,
          display: 'flex',
          flexDirection: 'row',
          alignItems: 'center',
          flexShrink: 0,
          ...shadows.top,
        }}
      >
        {TABS.map((tab) => (
          <NavLink
            key={tab.to}
            to={tab.to}
            className="dioks-nav-tab"
            style={{
              flex: 1,
              height: '100%',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 3,
              textDecoration: 'none',
            }}
          >
            {({ isActive }) => {
              const color = isActive ? tabBarTheme.activeTint : tabBarTheme.inactiveTint;
              return (
                <>
                  <TabChip focused={isActive}>{tab.icon(color)}</TabChip>
                  <span
                    style={{
                      fontFamily: fontFamily.semiBold,
                      fontWeight: fontWeights.semiBold,
                      fontSize: 10,
                      lineHeight: '12px',
                      letterSpacing: 0,
                      color,
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {tab.label}
                  </span>
                </>
              );
            }}
          </NavLink>
        ))}
      </nav>
    </div>
  );
}
