import { copyFileSync, mkdirSync } from "fs";
import path from "path";

const root = process.cwd();
const seed = path.join(root, "scripts", "sales-records-seed.json");
const dest = path.join(root, ".data", "sales-records.json");

mkdirSync(path.dirname(dest), { recursive: true });
copyFileSync(seed, dest);
console.log("Imported sales records →", dest);
