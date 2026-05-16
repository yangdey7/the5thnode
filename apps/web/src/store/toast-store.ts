"use client";

import { create } from "zustand";

export type ToastTone = "success" | "error" | "info";

export type ToastMessage = {
  id: string;
  title: string;
  description?: string;
  tone: ToastTone;
};

type AddToastInput = Omit<ToastMessage, "id">;

type ToastState = {
  toasts: ToastMessage[];
  addToast: (toast: AddToastInput) => void;
  removeToast: (id: string) => void;
};

export const useToastStore = create<ToastState>((set) => ({
  toasts: [],
  addToast: (toast) =>
    set((state) => ({
      toasts: [
        {
          ...toast,
          id: `${Date.now()}-${Math.random().toString(36).slice(2)}`,
        },
        ...state.toasts,
      ].slice(0, 4),
    })),
  removeToast: (id) =>
    set((state) => ({
      toasts: state.toasts.filter((toast) => toast.id !== id),
    })),
}));
