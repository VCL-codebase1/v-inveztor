import { api, call } from "../client";

/** S0 - getHealth / getReadiness */
export const healthService = {
  live: () => call(() => api.GET("/health")),
  ready: () => call(() => api.GET("/health/ready")),
};
