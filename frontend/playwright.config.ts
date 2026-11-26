import { randomBytes } from 'node:crypto'
import { existsSync } from 'node:fs'
import { resolve, join } from 'node:path'
import { defineConfig, devices } from '@playwright/test'

const backendDirectory = resolve(process.cwd(), '..', 'backend')
const localPython = join(backendDirectory, '.venv', 'Scripts', 'python.exe')
const python = process.env.PYTHON || (existsSync(localPython) ? localPython : 'python')
const apiEnvironment = {
  ...process.env,
  APP_ENV: 'test',
  SECRET_KEY: randomBytes(48).toString('base64url'),
  CORS_ORIGINS: 'http://127.0.0.1:5173',
  FRONTEND_URL: 'http://127.0.0.1:5173',
  LLM_API_KEY: '',
  SUPABASE_URL: '',
  SUPABASE_SERVICE_ROLE_KEY: '',
}
const frontendCommand = process.platform === 'win32'
  ? 'npm.cmd run dev -- --host 127.0.0.1'
  : 'npm run dev -- --host 127.0.0.1'

export default defineConfig({
  testDir: './e2e',
  fullyParallel: false,
  retries: process.env.CI ? 1 : 0,
  reporter: 'list',
  use: {
    baseURL: 'http://127.0.0.1:5173',
    trace: 'retain-on-failure',
    ...devices['Desktop Chrome'],
  },
  webServer: [
    {
      command: `"${python}" tests/start_e2e_server.py`,
      cwd: backendDirectory,
      env: apiEnvironment,
      url: 'http://127.0.0.1:8000/api/v1/health',
      reuseExistingServer: false,
      timeout: 120_000,
    },
    {
      command: frontendCommand,
      cwd: process.cwd(),
      env: { ...process.env, VITE_API_URL: 'http://127.0.0.1:8000' },
      url: 'http://127.0.0.1:5173',
      reuseExistingServer: false,
      timeout: 120_000,
    },
  ],
})
