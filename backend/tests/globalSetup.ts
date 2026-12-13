import { execSync } from 'child_process';
import dotenv from 'dotenv';

// Runs once before the whole test run: rebuilds the test database
// from the migrations so every run starts from a clean, known schema.
export default function globalSetup(): void {
  dotenv.config({ path: '.env.test', override: true });
  execSync('npx prisma migrate reset --force --skip-seed --skip-generate', {
    stdio: 'ignore',
    env: process.env,
  });
}
