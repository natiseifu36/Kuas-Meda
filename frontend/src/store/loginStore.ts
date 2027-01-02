// frontend/src/store/loginStore.ts

import { create } from "zustand";

export interface LoggedInUser {
  id: string;
  email: string;
  name?: string;
  role?: string;
  firstTimeLogin?: boolean;
  defaultFieldSlug?: string | null;
}

interface LoginState {
  user: LoggedInUser | null;
  token: string | null;

  setUser: (user: LoggedInUser, token: string) => void;
  logout: () => void;
}

const getStoredUser = (): LoggedInUser | null => {
  try {
    const user = localStorage.getItem("user");
    return user ? JSON.parse(user) : null;
  } catch {
    return null;
  }
};

const getStoredToken = (): string | null => {
  return localStorage.getItem("token");
};

export const useLoginStore = create<LoginState>((set) => ({
  user: getStoredUser(),
  token: getStoredToken(),

  setUser: (user, token) => {
    localStorage.setItem("user", JSON.stringify(user));
    localStorage.setItem("token", token);

    set({
      user,
      token,
    });
  },

  logout: () => {
    localStorage.removeItem("user");
    localStorage.removeItem("token");

    set({
      user: null,
      token: null,
    });
  },
}));
