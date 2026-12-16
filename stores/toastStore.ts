import { create } from 'zustand';

export type SystemToastTone = 'cyan' | 'gold' | 'violet' | 'emerald' | 'danger';

export interface SystemToastPayload {
  id: string;
  tag?: string;
  title: string;
  subtitle?: string;
  tone?: SystemToastTone;
  durationMs?: number;
}

interface ToastStore {
  currentToast: SystemToastPayload | null;
  modalHosts: string[];
  showSystemToast: (toast: Omit<SystemToastPayload, 'id'>) => void;
  dismissToast: () => void;
  pushModalHost: (id: string) => void;
  popModalHost: (id: string) => void;
}

let hideTimeout: ReturnType<typeof setTimeout> | null = null;

export const useToastStore = create<ToastStore>((set) => ({
  currentToast: null,
  modalHosts: [],

  showSystemToast: (toast) => {
    if (hideTimeout) {
      clearTimeout(hideTimeout);
      hideTimeout = null;
    }

    const id = `${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    const duration = toast.durationMs ?? 2600;

    set({
      currentToast: {
        id,
        tone: 'cyan',
        tag: '[ SISTEMA ]',
        ...toast,
      },
    });

    hideTimeout = setTimeout(() => {
      set((state) => (state.currentToast?.id === id ? { currentToast: null } : state));
      hideTimeout = null;
    }, duration);
  },

  dismissToast: () => {
    if (hideTimeout) {
      clearTimeout(hideTimeout);
      hideTimeout = null;
    }
    set({ currentToast: null });
  },

  pushModalHost: (id) => {
    set((state) => (state.modalHosts.includes(id) ? state : { modalHosts: [...state.modalHosts, id] }));
  },

  popModalHost: (id) => {
    set((state) => ({ modalHosts: state.modalHosts.filter((h) => h !== id) }));
  },
}));
