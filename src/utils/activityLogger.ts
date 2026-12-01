import { addDoc, collection } from 'firebase/firestore';
import { auth, db } from '@/lib/firebase';

export type LogCategory =
  | 'booking_create'
  | 'booking_update'
  | 'booking_delete'
  | 'status_change'
  | 'order_close'
  | 'payment'
  | 'pricing'
  | 'discount'
  | 'cancellation'
  | 'notes'
  | 'menu_settings'
  | 'system_settings'
  | 'access_control'
  | 'enquiry';

export interface ActivityActor {
  name?: string | null;
  email?: string | null;
  role?: string | null;
}

export interface ActivityLogInput {
  actor?: ActivityActor | null;
  category: LogCategory;
  action: string;
  description: string;
  bookingId?: string;
  customerName?: string;
  previousValue?: string;
  newValue?: string;
  metadata?: Record<string, any>;
}

export interface ActivityLogEntry {
  id: string;
  timestamp: string;
  actorName: string;
  actorEmail: string;
  actorRole: string;
  category: LogCategory;
  action: string;
  description: string;
  bookingId?: string;
  customerName?: string;
  previousValue?: string;
  newValue?: string;
  metadata?: Record<string, any>;
}

export const LOG_CATEGORY_META: Record<
  LogCategory,
  { label: string; badgeClass: string; dotClass: string }
> = {
  booking_create: {
    label: 'New Booking',
    badgeClass: 'bg-emerald-50 text-emerald-700 border border-emerald-200',
    dotClass: 'bg-emerald-500',
  },
  booking_update: {
    label: 'Booking Updated',
    badgeClass: 'bg-blue-50 text-blue-700 border border-blue-200',
    dotClass: 'bg-blue-500',
  },
  booking_delete: {
    label: 'Booking Deleted',
    badgeClass: 'bg-rose-50 text-rose-700 border border-rose-200',
    dotClass: 'bg-rose-600',
  },
  status_change: {
    label: 'Status Change',
    badgeClass: 'bg-indigo-50 text-indigo-700 border border-indigo-200',
    dotClass: 'bg-indigo-500',
  },
  order_close: {
    label: 'Order Closed',
    badgeClass: 'bg-emerald-100 text-emerald-900 border border-emerald-300',
    dotClass: 'bg-emerald-600',
  },
  payment: {
    label: 'Payment',
    badgeClass: 'bg-teal-50 text-teal-800 border border-teal-200',
    dotClass: 'bg-teal-500',
  },
  pricing: {
    label: 'Pricing & Deposit',
    badgeClass: 'bg-amber-50 text-amber-800 border border-amber-200',
    dotClass: 'bg-amber-500',
  },
  discount: {
    label: 'Discount',
    badgeClass: 'bg-purple-50 text-purple-700 border border-purple-200',
    dotClass: 'bg-purple-500',
  },
  cancellation: {
    label: 'Cancellation & Refund',
    badgeClass: 'bg-orange-50 text-orange-800 border border-orange-300',
    dotClass: 'bg-orange-500',
  },
  notes: {
    label: 'Notes Updated',
    badgeClass: 'bg-slate-100 text-slate-700 border border-slate-200',
    dotClass: 'bg-slate-500',
  },
  menu_settings: {
    label: 'Menus & Packages',
    badgeClass: 'bg-yellow-50 text-yellow-800 border border-yellow-200',
    dotClass: 'bg-yellow-500',
  },
  system_settings: {
    label: 'System Settings',
    badgeClass: 'bg-gray-100 text-gray-800 border border-gray-300',
    dotClass: 'bg-gray-600',
  },
  access_control: {
    label: 'Access Control',
    badgeClass: 'bg-cyan-50 text-cyan-800 border border-cyan-200',
    dotClass: 'bg-cyan-600',
  },
  enquiry: {
    label: 'Website Enquiry',
    badgeClass: 'bg-sky-50 text-sky-700 border border-sky-200',
    dotClass: 'bg-sky-500',
  },
};

function sanitizeForFirestore<T>(val: T): T {
  return JSON.parse(JSON.stringify(val));
}

export async function logActivity(input: ActivityLogInput): Promise<void> {
  try {
    const firebaseUser = auth.currentUser;
    const actorName =
      input.actor?.name?.trim() ||
      firebaseUser?.displayName ||
      firebaseUser?.email?.split('@')[0] ||
      'System';
    const actorEmail = input.actor?.email?.trim() || firebaseUser?.email || 'N/A';
    const actorRole = input.actor?.role?.trim() || 'Super Admin';

    const payload: Record<string, any> = {
      timestamp: new Date().toISOString(),
      actorName,
      actorEmail,
      actorRole,
      category: input.category,
      action: input.action,
      description: input.description,
    };

    if (input.bookingId) payload.bookingId = input.bookingId;
    if (input.customerName) payload.customerName = input.customerName;
    if (input.previousValue !== undefined && input.previousValue !== '') {
      payload.previousValue = String(input.previousValue);
    }
    if (input.newValue !== undefined && input.newValue !== '') {
      payload.newValue = String(input.newValue);
    }
    if (input.metadata && Object.keys(input.metadata).length > 0) {
      payload.metadata = sanitizeForFirestore(input.metadata);
    }

    await addDoc(collection(db, 'activity_logs'), sanitizeForFirestore(payload));
  } catch (err) {
    console.warn('Activity log write skipped:', err);
  }
}

const debounceTimers = new Map<string, ReturnType<typeof setTimeout>>();

export function logActivityDebounced(
  key: string,
  input: ActivityLogInput,
  delayMs: number = 900
): void {
  const existing = debounceTimers.get(key);
  if (existing) clearTimeout(existing);
  const timer = setTimeout(() => {
    debounceTimers.delete(key);
    void logActivity(input);
  }, delayMs);
  debounceTimers.set(key, timer);
}
