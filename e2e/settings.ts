export const PORT = 4100;
export const BASE_URL = `http://localhost:${PORT}`;
/** Erased at the start of every run, so its name must contain "test". */
export const DATABASE_URL =
  process.env.E2E_DATABASE_URL ?? "mysql://elmasry:localdev@127.0.0.1:3306/elmasry_e2e_test";
export const ADMIN_EMAIL = "admin@example.test";
export const TEMPORARY_PASSWORD = "Temporary-password-1";
export const ADMIN_PASSWORD = "Chosen-password-2";
