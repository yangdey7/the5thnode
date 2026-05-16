"use client";

import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

import { roles, type AuthResponse, type Role, type User } from "@/types";

function isRole(value: unknown): value is Role {
  return typeof value === "string" && roles.includes(value as Role);
}

function isStoredUser(value: unknown): value is User {
  if (!value || typeof value !== "object") {
    return false;
  }

  const user = value as Partial<User>;

  return Boolean(user.id && user.ndiId && user.status && isRole(user.role));
}

type AuthState = {
  isHydrated: boolean;
  selectedRole: Role | null;
  token: string | null;
  user: User | null;
  setSession: (session: AuthResponse) => User;
  logout: () => void;
  setHydrated: () => void;
};

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      isHydrated: false,
      selectedRole: null,
      token: null,
      user: null,
      setSession: (session) => {
        set({
          selectedRole: session.user.role,
          token: session.token,
          user: session.user
        });

        return session.user;
      },
      logout: () => set({ selectedRole: null, token: null, user: null }),
      setHydrated: () => set({ isHydrated: true })
    }),
    {
      name: "drukcred-auth",
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({
        selectedRole: state.selectedRole,
        token: state.token,
        user: state.user
      }),
      onRehydrateStorage: () => (state) => {
        if (state?.user && (!isStoredUser(state.user) || !state.token)) {
          state.logout();
        }

        state?.setHydrated();
      }
    }
  )
);
