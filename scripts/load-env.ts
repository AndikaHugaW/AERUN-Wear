import { existsSync } from "node:fs";
import { loadEnvFile } from "node:process";

/** Memuat .env.local untuk skrip CLI. Isinya tidak pernah dicetak. */
export function loadLocalEnv() {
  if (existsSync(".env.local")) {
    loadEnvFile(".env.local");
  }
}
