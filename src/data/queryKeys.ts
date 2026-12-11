/**
 * React Query cache keys — one namespace per entity, all factory functions so
 * invalidation can be as narrow (`detail(id)`) or as broad (`all`) as needed.
 * Lives in the data layer so customers/measurements/projects hooks share it.
 */
export const customerKeys = {
  all: ['customers'] as const,
  list: (query = '') => [...customerKeys.all, 'list', query] as const,
  detail: (id: string) => [...customerKeys.all, 'detail', id] as const,
  deleted: () => [...customerKeys.all, 'deleted'] as const,
  measurements: (id: string) => [...customerKeys.all, 'measurements', id] as const,
  currentMeasurement: (id: string) => [...customerKeys.all, 'measurements', id, 'current'] as const,
  /** R2.2 — one row per garment for a customer. */
  categoryMeasurements: (id: string) => [...customerKeys.all, 'category-measurements', id] as const,
};

export const projectKeys = {
  all: ['projects'] as const,
  list: (filter: string) => [...projectKeys.all, 'list', filter] as const,
  byCustomer: (customerId: string) => [...projectKeys.all, 'customer', customerId] as const,
  detail: (id: string) => [...projectKeys.all, 'detail', id] as const,
};

export const templateKeys = {
  all: ['templates'] as const,
  list: () => [...templateKeys.all, 'list'] as const,
};

/** The garment catalogue (R2.2). One cache entry — picker, form and manager share it. */
export const categoryKeys = {
  all: ['categories'] as const,
  list: () => [...categoryKeys.all, 'list'] as const,
};

export const reminderKeys = {
  all: ['reminders'] as const,
  due: (windowDays: number) => [...reminderKeys.all, 'due', windowDays] as const,
};

export const businessKeys = {
  all: ['business'] as const,
  detail: () => [...businessKeys.all, 'detail'] as const,
};

export const settingsKeys = {
  all: ['settings'] as const,
  detail: () => [...settingsKeys.all, 'detail'] as const,
};

export const whatsappKeys = {
  all: ['whatsapp'] as const,
  list: () => [...whatsappKeys.all, 'list'] as const,
};

export const referralKeys = {
  all: ['referrals'] as const,
  list: () => [...referralKeys.all, 'list'] as const,
};

export const subscriptionKeys = {
  all: ['subscription'] as const,
};

export const financeKeys = {
  all: ['finance'] as const,
  list: () => [...financeKeys.all, 'list'] as const,
};

export const communityKeys = {
  all: ['community'] as const,
  list: () => [...communityKeys.all, 'list'] as const,
  detail: (id: string) => [...communityKeys.all, 'detail', id] as const,
  messages: (id: string) => [...communityKeys.all, 'messages', id] as const,
  directory: (query = '') => [...communityKeys.all, 'directory', query] as const,
  invites: () => [...communityKeys.all, 'invites'] as const,
};

export const systemKeys = {
  all: ['system'] as const,
  config: () => [...systemKeys.all, 'config'] as const,
  promos: () => [...systemKeys.all, 'promos'] as const,
};

export const adminKeys = {
  all: ['admin'] as const,
  tailors: () => [...adminKeys.all, 'tailors'] as const,
  marketers: () => [...adminKeys.all, 'marketers'] as const,
  payouts: () => [...adminKeys.all, 'payouts'] as const,
  config: () => [...adminKeys.all, 'config'] as const,
  promos: () => [...adminKeys.all, 'promos'] as const,
  whatsappTemplates: () => [...adminKeys.all, 'whatsapp-templates'] as const,
  adminUsers: () => [...adminKeys.all, 'admin-users'] as const,
};

export const catalogKeys = {
  all: ['catalog'] as const,
  list: () => [...catalogKeys.all, 'list'] as const,
};

export const marketerKeys = {
  all: ['marketer'] as const,
  profile: () => [...marketerKeys.all, 'profile'] as const,
  referrals: () => [...marketerKeys.all, 'referrals'] as const,
  payouts: () => [...marketerKeys.all, 'payouts'] as const,
};

export const staffKeys = {
  all: ['staff'] as const,
  list: () => [...staffKeys.all, 'list'] as const,
};
