"use client";

import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

import type { Role, User } from "@/lib/types";

type AuthState = {
  isHydrated: boolean;
  token: string | null;
  user: User | null;
  loginWithRole: (role: Role) => User;
  logout: () => void;
  setHydrated: () => void;
};

const demoUsers: Record<Role, User> = {
  candidate: {
    id: "user-candidate-001",
    name: "Karma Dorji",
    email: "karma.candidate@example.bt",
    role: "candidate"
  },
  institution: {
    id: "user-institution-001",
    name: "Royal Thimphu College",
    email: "registrar@example.bt",
    role: "institution"
  },
  employer: {
    id: "user-employer-001",
    name: "Bhutan Digital Works",
    email: "talent@example.bt",
    role: "employer"
  },
  admin: {
    id: "user-admin-001",
    name: "Platform Admin",
    email: "admin@example.bt",
    role: "admin"
  }
};

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      isHydrated: false,
      token: null,
      user: null,
      loginWithRole: (role) => {
        const user = demoUsers[role];

        set({
          token: `mock-ndi-${role}-${Date.now()}`,
          user
        });

        return user;
      },
      logout: () => set({ token: null, user: null }),
      setHydrated: () => set({ isHydrated: true })
    }),
    {
      name: "the5thnode-auth",
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({
        token: state.token,
        user: state.user
      }),
      onRehydrateStorage: () => (state) => {
        state?.setHydrated();
      }
    }
  )
);

