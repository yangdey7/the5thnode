"use client";

import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

import { demoUsers } from "@/constants/roles";
import { roles, type Role, type User } from "@/types";

function isRole(value: unknown): value is Role {
  return typeof value === "string" && roles.includes(value as Role);
}

type AuthState = {
  isHydrated: boolean;
  selectedRole: Role | null;
  token: string | null;
  user: User | null;
  loginWithRole: (role: Role) => User;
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
      loginWithRole: (role) => {
        const user = demoUsers[role];

        set({
          selectedRole: role,
          token: `mock-bhutan-ndi-${role}-${Date.now()}`,
          user
        });

        return user;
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
        if (state?.user && !isRole(state.user.role)) {
          state.logout();
        }

        state?.setHydrated();
      }
    }
  )
);
