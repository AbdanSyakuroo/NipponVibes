import { mkdirSync, rmSync } from "node:fs";

mkdirSync("data", { recursive: true });
for (const suffix of ["", "-wal", "-shm"]) rmSync(`data/test.db${suffix}`, { force: true });
