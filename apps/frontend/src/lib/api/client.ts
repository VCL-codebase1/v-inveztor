import createClient from "openapi-fetch";
import type { paths } from "./schema";

const baseUrl = process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:4010";

export const api = createClient<paths>({
  baseUrl,
  headers: { Accept: "application/json" },
});

// Example:
// const { data, error, response } = await api.GET("/invoices", {
//   params: { query: { limit: 20 } },
//   headers: { Authorization: `Bearer ${accessToken}` },
// });
