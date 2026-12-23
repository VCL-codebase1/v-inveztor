import { api, call, callVoid } from "../client";
import { session } from "../session";
import type { components } from "@v-inveztor/contracts";

export type User = components["schemas"]["User"];
export type RegisterInput = components["schemas"]["RegisterRequest"];

/** S1 - Identity and user profile (operationIds in comments). */
export const authService = {
  /** registerAccount */
  async register(input: RegisterInput) {
    const data = await call(() => api.POST("/auth/register", { body: input }));
    session.set(data);
    return data.user;
  },

  /** login */
  async login(identifier: string, password: string) {
    const data = await call(() => api.POST("/auth/login", { body: { identifier, password } }));
    session.set(data);
    return data.user;
  },

  /** logout - always drops the local session, even if the revoke call fails. */
  async logout() {
    try {
      await callVoid(() => api.POST("/auth/logout"));
    } finally {
      session.clear();
    }
  },

  /** requestPasswordReset (POST /auth/forgot-password) */
  requestPasswordReset(email: string) {
    return call(() => api.POST("/auth/forgot-password", { body: { email } }));
  },

  /** resetPassword */
  resetPassword(token: string, newPassword: string) {
    return call(() => api.POST("/auth/reset-password", { body: { token, newPassword } }));
  },

  /** verifyEmail */
  verifyEmail(token: string) {
    return call(() => api.POST("/auth/verify-email", { body: { token } }));
  },

  /** resendVerification */
  resendVerification(email: string) {
    return call(() => api.POST("/auth/resend-verification", { body: { email } }));
  },

  /** getCurrentUser */
  getCurrentUser() {
    return call(() => api.GET("/users/me"));
  },

  /** updateCurrentUser */
  updateCurrentUser(patch: components["schemas"]["UpdateUserRequest"]) {
    return call(() => api.PATCH("/users/me", { body: patch }));
  },
};
