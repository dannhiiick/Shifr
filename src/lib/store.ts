import { create } from 'zustand';

export interface User {
  id: string;
  username: string;
  email: string;
}

export interface Note {
  id: string;
  title: string;
  ciphertext: string;
  userId: string;
  colorTag: string;
  isPinned: boolean;
  isArchived: boolean;
  createdAt: string;
  updatedAt: string;
}

interface AppState {
  currentUser: User | null;
  notes: Note[];
  activeNoteId: string | null;
  authModalOpen: boolean;
  authModalTab: 'login' | 'register';
  sidebarOpen: boolean;
  graphOpen: boolean;

  login: (user: User) => void;
  logout: () => void;
  setNotes: (notes: Note[]) => void;
  addNote: (note: Note) => void;
  updateNote: (note: Note) => void;
  removeNote: (id: string) => void;
  selectNote: (id: string | null) => void;
  openAuthModal: (tab?: 'login' | 'register') => void;
  closeAuthModal: () => void;
  toggleSidebar: () => void;
  setSidebarOpen: (open: boolean) => void;
  toggleGraph: () => void;
}

export const useAppStore = create<AppState>((set) => ({
  currentUser: null,
  notes: [],
  activeNoteId: null,
  authModalOpen: false,
  authModalTab: 'login',
  sidebarOpen: false,
  graphOpen: false,

  login: (user) => set({ currentUser: user }),
  logout: () => set({ currentUser: null, notes: [], activeNoteId: null }),

  setNotes: (notes) => set({ notes }),
  addNote: (note) => set((s) => ({ notes: [note, ...s.notes] })),
  updateNote: (note) => set((s) => ({
    notes: s.notes.map((n) => (n.id === note.id ? note : n)),
  })),
  removeNote: (id) => set((s) => ({
    notes: s.notes.filter((n) => n.id !== id),
    activeNoteId: s.activeNoteId === id ? null : s.activeNoteId,
  })),

  selectNote: (id) => set({ activeNoteId: id }),
  openAuthModal: (tab = 'login') => set({ authModalOpen: true, authModalTab: tab }),
  closeAuthModal: () => set({ authModalOpen: false }),
  toggleSidebar: () => set((s) => ({ sidebarOpen: !s.sidebarOpen })),
  setSidebarOpen: (open) => set({ sidebarOpen: open }),
  toggleGraph: () => set((s) => ({ graphOpen: !s.graphOpen })),
}));
