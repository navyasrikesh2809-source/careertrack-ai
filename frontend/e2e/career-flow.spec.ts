import { randomUUID } from 'node:crypto'
import { expect, test } from '@playwright/test'

function createTextPdf(): Buffer {
  const text = 'Developed REST APIs using Python and FastAPI.'
  const stream = `BT /F1 14 Tf 72 720 Td (${text}) Tj ET`
  const objects = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>',
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
    `<< /Length ${Buffer.byteLength(stream, 'ascii')} >>\nstream\n${stream}\nendstream`,
  ]
  let document = '%PDF-1.4\n'
  const offsets = [0]
  for (let index = 0; index < objects.length; index += 1) {
    offsets.push(Buffer.byteLength(document, 'ascii'))
    document += `${index + 1} 0 obj\n${objects[index]}\nendobj\n`
  }
  const xrefOffset = Buffer.byteLength(document, 'ascii')
  document += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`
  for (const offset of offsets.slice(1)) {
    document += `${String(offset).padStart(10, '0')} 00000 n \n`
  }
  document += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`
  return Buffer.from(document, 'ascii')
}

test('registers, creates and updates an application, uploads a resume, analyzes it, and sees dashboard metrics', async ({ page }) => {
  const email = `e2e-${randomUUID()}@example.com`
  const password = 'SecurePassword123!'

  await page.goto('/register')
  await page.getByLabel('Full name').fill('E2E Career Seeker')
  await page.getByLabel('Email').fill(email)
  await page.getByLabel('Password', { exact: true }).fill(password)
  await page.getByLabel('Confirm password').fill(password)
  await page.getByRole('button', { name: 'Create account' }).click()
  await expect(page).toHaveURL(/\/app\/dashboard$/)

  await page.getByRole('link', { name: 'Settings' }).click()
  await page.getByRole('button', { name: 'Sign out' }).click()
  await expect(page).toHaveURL(/\/login$/)
  await page.getByLabel('Email').fill(email)
  await page.getByLabel('Password').fill(password)
  await page.getByRole('button', { name: 'Sign in' }).click()
  await expect(page).toHaveURL(/\/app\/settings$/)

  await page.getByRole('link', { name: 'Applications' }).click()
  await page.getByRole('link', { name: 'Add application' }).click()
  await page.getByLabel('Job title').fill('Backend Engineer')
  await page.getByLabel('Company name').fill('Northstar')
  await page.getByRole('button', { name: 'Create application' }).click()
  await expect(page.getByRole('heading', { name: 'Backend Engineer' })).toBeVisible()

  await page.getByRole('link', { name: 'Edit application' }).click()
  await page.getByLabel('Status').selectOption('Interview')
  const interviewAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)
  const localInterviewAt = new Date(interviewAt.getTime() - interviewAt.getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 16)
  await page.getByLabel('Interview date and time').fill(localInterviewAt)
  await page.getByRole('button', { name: 'Save changes' }).click()
  await expect(page.getByText('Interview', { exact: true })).toBeVisible()

  await page.getByRole('link', { name: 'Resumes' }).click()
  await page.locator('input[type="file"]').setInputFiles({
    name: 'e2e-resume.pdf',
    mimeType: 'application/pdf',
    buffer: createTextPdf(),
  })
  await expect(page.getByRole('heading', { name: 'e2e-resume.pdf' })).toBeVisible()

  await page.getByRole('link', { name: 'Resume Analyzer' }).click()
  await page.getByLabel('Target role').fill('Backend Engineer')
  await page.getByRole('button', { name: 'Analyze resume' }).click()
  await expect(page.getByText('Skills found')).toBeVisible()
  await expect(page.getByText(/Development mock/)).toBeVisible()

  await page.getByRole('link', { name: 'Dashboard' }).click()
  const statistics = page.getByRole('region', { name: 'Career statistics' })
  await expect(statistics.getByText('Total applications')).toBeVisible()
  await expect(
    statistics.getByRole('article').filter({ hasText: 'Total applications' }),
  ).toContainText('1')
  await expect(page.getByRole('link', { name: /Backend Engineer · Northstar/ })).toBeVisible()
})
