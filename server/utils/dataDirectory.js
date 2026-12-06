import { fileURLToPath } from "node:url";

export const dataDir = process.env.PHONE_REPAIR_DATA_DIR ||
  fileURLToPath(new URL("../../data", import.meta.url));
