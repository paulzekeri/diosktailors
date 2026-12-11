import { matchesCustomerQuery } from '@/lib/search';
import { isOverdue } from '@/lib/projectStatus';
import { storage } from '@/lib/storage';
import { matchesProjectFilter } from '@/features/projects/filter';
import {
  RepositoryError,
  type ProjectFilter,
  type Repository,
} from './repository';
import type {
  CategoryMeasurement,
  Customer,
  NewCategoryMeasurement,
  NewCustomer,
  NewProject,
  Project,
  ProjectStatus,
} from './types';

const QUEUE_KEY = 'dioks.offlineQueue.v1';
const CACHE_KEY = 'dioks.offlineCache.v1';

export type OfflineMutation =
  | {
      id: string;
      type: 'measurement_save';
      createdAt: string;
      businessId: string;
      payload: NewCategoryMeasurement;
    }
  | {
      id: string;
      type: 'measurement_remove';
      createdAt: string;
      businessId: string;
      payload: { customerId: string; categoryId: string };
    }
  | {
      id: string;
      type: 'project_create';
      createdAt: string;
      businessId: string;
      tempId: string;
      payload: NewProject;
    }
  | {
      id: string;
      type: 'project_update';
      createdAt: string;
      businessId: string;
      payload: { id: string; patch: Partial<Project> };
    }
  | {
      id: string;
      type: 'project_set_status';
      createdAt: string;
      businessId: string;
      payload: { id: string; status: ProjectStatus };
    }
  | {
      id: string;
      type: 'customer_create';
      createdAt: string;
      businessId: string;
      tempId: string;
      payload: NewCustomer;
    }
  | {
      id: string;
      type: 'customer_update';
      createdAt: string;
      businessId: string;
      payload: { id: string; patch: Partial<Customer> };
    };

interface BusinessOfflineCache {
  customers: Customer[];
  measurementsByCustomer: Record<string, CategoryMeasurement[]>;
  projects: Project[];
}

type OfflineCacheStore = Record<string, BusinessOfflineCache>;

let onlineOverrideForTests: boolean | null = null;
let inFlightFlush: Promise<{ synced: number; failed: number; remaining: number }> | null = null;

export function setNetworkOnlineOverrideForTests(online: boolean | null): void {
  onlineOverrideForTests = online;
}

export function isNavigatorOnline(): boolean {
  if (onlineOverrideForTests !== null) return onlineOverrideForTests;
  if (typeof navigator !== 'undefined' && typeof navigator.onLine === 'boolean') {
    return navigator.onLine;
  }
  return true;
}

function isNetworkFailure(error: unknown): boolean {
  return error instanceof RepositoryError && error.code === 'network';
}

function uid(prefix: string): string {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

async function readQueue(): Promise<OfflineMutation[]> {
  const raw = await storage.getItem(QUEUE_KEY);
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as OfflineMutation[]) : [];
  } catch {
    return [];
  }
}

async function writeQueue(queue: OfflineMutation[]): Promise<void> {
  if (queue.length === 0) {
    await storage.removeItem(QUEUE_KEY);
    return;
  }
  await storage.setItem(QUEUE_KEY, JSON.stringify(queue));
}

async function readCacheStore(): Promise<OfflineCacheStore> {
  const raw = await storage.getItem(CACHE_KEY);
  if (!raw) return {};
  try {
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? (parsed as OfflineCacheStore) : {};
  } catch {
    return {};
  }
}

async function writeCacheStore(store: OfflineCacheStore): Promise<void> {
  await storage.setItem(CACHE_KEY, JSON.stringify(store));
}

function getBucket(store: OfflineCacheStore, businessId: string): BusinessOfflineCache {
  if (!store[businessId]) {
    store[businessId] = {
      customers: [],
      measurementsByCustomer: {},
      projects: [],
    };
  }
  return store[businessId];
}

async function resolveBusinessScope(baseRepo: Repository): Promise<string> {
  try {
    const session = await baseRepo.auth.getSession();
    return session?.businessId ?? 'default';
  } catch {
    return 'default';
  }
}

async function enqueueMutation(mutation: OfflineMutation): Promise<void> {
  const queue = await readQueue();
  const next = queue.filter((existing) => {
    if (existing.businessId !== mutation.businessId) return true;

    if (
      (mutation.type === 'measurement_save' || mutation.type === 'measurement_remove') &&
      (existing.type === 'measurement_save' || existing.type === 'measurement_remove')
    ) {
      return !(
        existing.payload.customerId === mutation.payload.customerId &&
        existing.payload.categoryId === mutation.payload.categoryId
      );
    }

    if (mutation.type === 'project_set_status' && existing.type === 'project_set_status') {
      return existing.payload.id !== mutation.payload.id;
    }

    return true;
  });

  next.push(mutation);
  await writeQueue(next);
}

function mergeListById<T extends { id: string }>(existing: T[], incoming: T[]): T[] {
  const map = new Map<string, T>();
  for (const item of existing) map.set(item.id, item);
  for (const item of incoming) map.set(item.id, item);
  return Array.from(map.values());
}

export async function listOfflineQueue(businessId?: string): Promise<OfflineMutation[]> {
  const queue = await readQueue();
  if (!businessId) return queue;
  return queue.filter((item) => item.businessId === businessId);
}

export async function clearOfflineData(): Promise<void> {
  await storage.multiRemove([QUEUE_KEY, CACHE_KEY]);
}

function filterCachedProjects(projects: Project[], filter: ProjectFilter = 'active'): Project[] {
  return projects
    .filter((project) => matchesProjectFilter(project, filter, isOverdue(project)))
    .sort((a, b) => a.expectedDeliveryAt.localeCompare(b.expectedDeliveryAt));
}

export async function flushOfflineQueue(
  baseRepo: Repository,
): Promise<{ synced: number; failed: number; remaining: number }> {
  if (inFlightFlush) return inFlightFlush;

  inFlightFlush = (async () => {
    if (!isNavigatorOnline()) {
      const current = await readQueue();
      return { synced: 0, failed: 0, remaining: current.length };
    }

    const session = await baseRepo.auth.getSession();
    const queue = await readQueue();
    if (queue.length === 0 || !session?.businessId) {
      return { synced: 0, failed: 0, remaining: queue.length };
    }

    const activeBusinessId = session.businessId;
    const idMap = new Map<string, string>();
    const remaining: OfflineMutation[] = [];
    let synced = 0;
    let failed = 0;
    let stoppedOnNetwork = false;

    for (let i = 0; i < queue.length; i += 1) {
      const item = queue[i]!;
      if (stoppedOnNetwork || item.businessId !== activeBusinessId) {
        remaining.push(item);
        continue;
      }

      const resolveId = (rawId: string) => idMap.get(rawId) ?? rawId;

      try {
        switch (item.type) {
          case 'customer_create': {
            const created = await baseRepo.customers.create(item.payload);
            idMap.set(item.tempId, created.id);
            break;
          }
          case 'customer_update': {
            await baseRepo.customers.update(resolveId(item.payload.id), item.payload.patch);
            break;
          }
          case 'measurement_save': {
            await baseRepo.measurements.save({
              ...item.payload,
              customerId: resolveId(item.payload.customerId),
            });
            break;
          }
          case 'measurement_remove': {
            await baseRepo.measurements.remove(
              resolveId(item.payload.customerId),
              item.payload.categoryId,
            );
            break;
          }
          case 'project_create': {
            const created = await baseRepo.projects.create({
              ...item.payload,
              customerId: resolveId(item.payload.customerId),
            });
            idMap.set(item.tempId, created.id);
            break;
          }
          case 'project_update': {
            await baseRepo.projects.update(resolveId(item.payload.id), item.payload.patch);
            break;
          }
          case 'project_set_status': {
            await baseRepo.projects.setStatus(resolveId(item.payload.id), item.payload.status);
            break;
          }
        }
        synced += 1;
      } catch (error) {
        if (isNetworkFailure(error) || !isNavigatorOnline()) {
          stoppedOnNetwork = true;
          remaining.push(item);
        } else {
          // Non-network rejection (e.g. validation or removed record): drop from queue
          failed += 1;
        }
      }
    }

    await writeQueue(remaining);

    // Refresh local snapshot for active business if any mutations synced
    if (synced > 0) {
      try {
        const [customers, projects] = await Promise.all([
          baseRepo.customers.list(),
          baseRepo.projects.list('all'),
        ]);
        const store = await readCacheStore();
        const bucket = getBucket(store, activeBusinessId);
        bucket.customers = customers;
        bucket.projects = projects;
        await writeCacheStore(store);
      } catch {
        // Ignore cache refresh failure
      }
    }

    return { synced, failed, remaining: remaining.length };
  })();

  try {
    return await inFlightFlush;
  } finally {
    inFlightFlush = null;
  }
}

/**
 * Wraps a Repository with a lightweight frontend offline read cache and mutation
 * queue for measurements, jobs (projects), and customer profiles.
 * Sensitive financial/admin mutations remain online-only.
 */
export function withOfflineSync(baseRepo: Repository): Repository {
  const customers: Repository['customers'] = {
    async list(query?: string): Promise<Customer[]> {
      const businessId = await resolveBusinessScope(baseRepo);
      if (isNavigatorOnline()) {
        try {
          const rows = await baseRepo.customers.list(query);
          if (!query?.trim()) {
            const store = await readCacheStore();
            const bucket = getBucket(store, businessId);
            bucket.customers = rows;
            await writeCacheStore(store);
          }
          return rows;
        } catch (error) {
          if (!isNetworkFailure(error)) throw error;
        }
      }

      const store = await readCacheStore();
      const bucket = getBucket(store, businessId);
      const q = (query ?? '').trim();
      if (!q) return bucket.customers;
      return bucket.customers.filter((c) => matchesCustomerQuery(c, q));
    },

    async get(id: string): Promise<Customer> {
      const businessId = await resolveBusinessScope(baseRepo);
      if (isNavigatorOnline()) {
        try {
          const customer = await baseRepo.customers.get(id);
          const store = await readCacheStore();
          const bucket = getBucket(store, businessId);
          bucket.customers = mergeListById(bucket.customers, [customer]);
          await writeCacheStore(store);
          return customer;
        } catch (error) {
          if (!isNetworkFailure(error)) throw error;
        }
      }

      const store = await readCacheStore();
      const found = getBucket(store, businessId).customers.find((c) => c.id === id);
      if (!found) throw new RepositoryError('not_found');
      return found;
    },

    async create(input: NewCustomer): Promise<Customer> {
      const businessId = await resolveBusinessScope(baseRepo);
      if (isNavigatorOnline()) {
        try {
          const created = await baseRepo.customers.create(input);
          const store = await readCacheStore();
          const bucket = getBucket(store, businessId);
          bucket.customers = mergeListById(bucket.customers, [created]);
          await writeCacheStore(store);
          return created;
        } catch (error) {
          if (!isNetworkFailure(error)) throw error;
        }
      }

      const nowIso = new Date().toISOString();
      const tempId = uid('offline_cust');
      const optimistic: Customer = {
        ...input,
        id: tempId,
        businessId,
        createdAt: nowIso,
        updatedAt: nowIso,
      };
      const store = await readCacheStore();
      const bucket = getBucket(store, businessId);
      bucket.customers = mergeListById(bucket.customers, [optimistic]);
      await writeCacheStore(store);

      await enqueueMutation({
        id: uid('q'),
        type: 'customer_create',
        createdAt: nowIso,
        businessId,
        tempId,
        payload: input,
      });
      return optimistic;
    },

    async update(id: string, patch: Partial<Customer>): Promise<Customer> {
      const businessId = await resolveBusinessScope(baseRepo);
      if (isNavigatorOnline()) {
        try {
          const updated = await baseRepo.customers.update(id, patch);
          const store = await readCacheStore();
          const bucket = getBucket(store, businessId);
          bucket.customers = mergeListById(bucket.customers, [updated]);
          await writeCacheStore(store);
          return updated;
        } catch (error) {
          if (!isNetworkFailure(error)) throw error;
        }
      }

      const store = await readCacheStore();
      const bucket = getBucket(store, businessId);
      const existing = bucket.customers.find((c) => c.id === id);
      if (!existing) throw new RepositoryError('not_found');

      const nowIso = new Date().toISOString();
      const optimistic: Customer = {
        ...existing,
        ...patch,
        id: existing.id,
        businessId: existing.businessId,
        updatedAt: nowIso,
      };
      bucket.customers = mergeListById(bucket.customers, [optimistic]);
      await writeCacheStore(store);

      await enqueueMutation({
        id: uid('q'),
        type: 'customer_update',
        createdAt: nowIso,
        businessId,
        payload: { id, patch },
      });
      return optimistic;
    },

    softDelete: baseRepo.customers.softDelete,
    restore: baseRepo.customers.restore,
    listDeleted: baseRepo.customers.listDeleted,
    purge: baseRepo.customers.purge,
  };

  const measurements: Repository['measurements'] = {
    async listByCustomer(customerId: string): Promise<CategoryMeasurement[]> {
      const businessId = await resolveBusinessScope(baseRepo);
      if (isNavigatorOnline()) {
        try {
          const rows = await baseRepo.measurements.listByCustomer(customerId);
          const store = await readCacheStore();
          const bucket = getBucket(store, businessId);
          bucket.measurementsByCustomer[customerId] = rows;
          await writeCacheStore(store);
          return rows;
        } catch (error) {
          if (!isNetworkFailure(error)) throw error;
        }
      }

      const store = await readCacheStore();
      return getBucket(store, businessId).measurementsByCustomer[customerId] ?? [];
    },

    async get(customerId: string, categoryId: string): Promise<CategoryMeasurement | null> {
      const list = await measurements.listByCustomer(customerId);
      return list.find((m) => m.categoryId === categoryId) ?? null;
    },

    async save(input: NewCategoryMeasurement): Promise<CategoryMeasurement> {
      const businessId = await resolveBusinessScope(baseRepo);
      if (isNavigatorOnline()) {
        try {
          const saved = await baseRepo.measurements.save(input);
          const store = await readCacheStore();
          const bucket = getBucket(store, businessId);
          const existing = bucket.measurementsByCustomer[input.customerId] ?? [];
          bucket.measurementsByCustomer[input.customerId] = [
            ...existing.filter((m) => m.categoryId !== input.categoryId),
            saved,
          ];
          await writeCacheStore(store);
          return saved;
        } catch (error) {
          if (!isNetworkFailure(error)) throw error;
        }
      }

      const nowIso = new Date().toISOString();
      const store = await readCacheStore();
      const bucket = getBucket(store, businessId);
      const existing = bucket.measurementsByCustomer[input.customerId] ?? [];
      const prev = existing.find((m) => m.categoryId === input.categoryId);
      const optimistic: CategoryMeasurement = {
        id: prev?.id ?? uid('offline_cm'),
        businessId,
        customerId: input.customerId,
        categoryId: input.categoryId,
        data: { ...input.data },
        unit: input.unit,
        notes: input.notes,
        updatedAt: nowIso,
      };
      bucket.measurementsByCustomer[input.customerId] = [
        ...existing.filter((m) => m.categoryId !== input.categoryId),
        optimistic,
      ];
      await writeCacheStore(store);

      await enqueueMutation({
        id: uid('q'),
        type: 'measurement_save',
        createdAt: nowIso,
        businessId,
        payload: input,
      });
      return optimistic;
    },

    async remove(customerId: string, categoryId: string): Promise<void> {
      const businessId = await resolveBusinessScope(baseRepo);
      if (isNavigatorOnline()) {
        try {
          await baseRepo.measurements.remove(customerId, categoryId);
          const store = await readCacheStore();
          const bucket = getBucket(store, businessId);
          const existing = bucket.measurementsByCustomer[customerId] ?? [];
          bucket.measurementsByCustomer[customerId] = existing.filter(
            (m) => m.categoryId !== categoryId,
          );
          await writeCacheStore(store);
          return;
        } catch (error) {
          if (!isNetworkFailure(error)) throw error;
        }
      }

      const store = await readCacheStore();
      const bucket = getBucket(store, businessId);
      const existing = bucket.measurementsByCustomer[customerId] ?? [];
      bucket.measurementsByCustomer[customerId] = existing.filter(
        (m) => m.categoryId !== categoryId,
      );
      await writeCacheStore(store);

      await enqueueMutation({
        id: uid('q'),
        type: 'measurement_remove',
        createdAt: new Date().toISOString(),
        businessId,
        payload: { customerId, categoryId },
      });
    },
  };

  const projects: Repository['projects'] = {
    async list(filter: ProjectFilter = 'active'): Promise<Project[]> {
      const businessId = await resolveBusinessScope(baseRepo);
      if (isNavigatorOnline()) {
        try {
          const rows = await baseRepo.projects.list(filter);
          const store = await readCacheStore();
          const bucket = getBucket(store, businessId);
          bucket.projects = filter === 'all' ? rows : mergeListById(bucket.projects, rows);
          await writeCacheStore(store);
          return rows;
        } catch (error) {
          if (!isNetworkFailure(error)) throw error;
        }
      }

      const store = await readCacheStore();
      return filterCachedProjects(getBucket(store, businessId).projects, filter);
    },

    async byCustomer(customerId: string): Promise<Project[]> {
      const businessId = await resolveBusinessScope(baseRepo);
      if (isNavigatorOnline()) {
        try {
          const rows = await baseRepo.projects.byCustomer(customerId);
          const store = await readCacheStore();
          const bucket = getBucket(store, businessId);
          bucket.projects = mergeListById(bucket.projects, rows);
          await writeCacheStore(store);
          return rows;
        } catch (error) {
          if (!isNetworkFailure(error)) throw error;
        }
      }

      const store = await readCacheStore();
      return getBucket(store, businessId)
        .projects.filter((p) => p.customerId === customerId)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    },

    async get(id: string): Promise<Project> {
      const businessId = await resolveBusinessScope(baseRepo);
      if (isNavigatorOnline()) {
        try {
          const project = await baseRepo.projects.get(id);
          const store = await readCacheStore();
          const bucket = getBucket(store, businessId);
          bucket.projects = mergeListById(bucket.projects, [project]);
          await writeCacheStore(store);
          return project;
        } catch (error) {
          if (!isNetworkFailure(error)) throw error;
        }
      }

      const store = await readCacheStore();
      const found = getBucket(store, businessId).projects.find((p) => p.id === id);
      if (!found) throw new RepositoryError('not_found');
      return found;
    },

    async create(input: NewProject): Promise<Project> {
      const businessId = await resolveBusinessScope(baseRepo);
      if (isNavigatorOnline()) {
        try {
          const created = await baseRepo.projects.create(input);
          const store = await readCacheStore();
          const bucket = getBucket(store, businessId);
          bucket.projects = mergeListById(bucket.projects, [created]);
          await writeCacheStore(store);
          return created;
        } catch (error) {
          if (!isNetworkFailure(error)) throw error;
        }
      }

      const nowIso = new Date().toISOString();
      const tempId = uid('offline_proj');
      const { initialPayments: _ip, depositPaid: _dp, attachmentIds: _att, ...rest } = input;
      const optimistic: Project = {
        ...rest,
        id: tempId,
        businessId,
        status: input.status ?? 'pending',
        attachments: [],
        createdAt: nowIso,
        updatedAt: nowIso,
      };
      const store = await readCacheStore();
      const bucket = getBucket(store, businessId);
      bucket.projects = mergeListById(bucket.projects, [optimistic]);
      await writeCacheStore(store);

      await enqueueMutation({
        id: uid('q'),
        type: 'project_create',
        createdAt: nowIso,
        businessId,
        tempId,
        payload: input,
      });
      return optimistic;
    },

    async update(id: string, patch: Partial<Project>): Promise<Project> {
      const businessId = await resolveBusinessScope(baseRepo);
      if (isNavigatorOnline()) {
        try {
          const updated = await baseRepo.projects.update(id, patch);
          const store = await readCacheStore();
          const bucket = getBucket(store, businessId);
          bucket.projects = mergeListById(bucket.projects, [updated]);
          await writeCacheStore(store);
          return updated;
        } catch (error) {
          if (!isNetworkFailure(error)) throw error;
        }
      }

      const store = await readCacheStore();
      const bucket = getBucket(store, businessId);
      const existing = bucket.projects.find((p) => p.id === id);
      if (!existing) throw new RepositoryError('not_found');

      const nowIso = new Date().toISOString();
      const optimistic: Project = {
        ...existing,
        ...patch,
        id: existing.id,
        businessId: existing.businessId,
        updatedAt: nowIso,
      };
      bucket.projects = mergeListById(bucket.projects, [optimistic]);
      await writeCacheStore(store);

      await enqueueMutation({
        id: uid('q'),
        type: 'project_update',
        createdAt: nowIso,
        businessId,
        payload: { id, patch },
      });
      return optimistic;
    },

    async setStatus(id: string, status: ProjectStatus): Promise<Project> {
      const businessId = await resolveBusinessScope(baseRepo);
      if (isNavigatorOnline()) {
        try {
          const updated = await baseRepo.projects.setStatus(id, status);
          const store = await readCacheStore();
          const bucket = getBucket(store, businessId);
          bucket.projects = mergeListById(bucket.projects, [updated]);
          await writeCacheStore(store);
          return updated;
        } catch (error) {
          if (!isNetworkFailure(error)) throw error;
        }
      }

      const store = await readCacheStore();
      const bucket = getBucket(store, businessId);
      const existing = bucket.projects.find((p) => p.id === id);
      if (!existing) throw new RepositoryError('not_found');

      const nowIso = new Date().toISOString();
      const optimistic: Project = {
        ...existing,
        status,
        collectedAt: status === 'delivered' ? nowIso.slice(0, 10) : existing.collectedAt,
        updatedAt: nowIso,
      };
      bucket.projects = mergeListById(bucket.projects, [optimistic]);
      await writeCacheStore(store);

      await enqueueMutation({
        id: uid('q'),
        type: 'project_set_status',
        createdAt: nowIso,
        businessId,
        payload: { id, status },
      });
      return optimistic;
    },
  };

  return {
    ...baseRepo,
    customers,
    measurements,
    projects,
  };
}
