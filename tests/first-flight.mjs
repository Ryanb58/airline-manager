// Work through a real first departure before exercising expansion screens.
export async function land(page) {
  const control = page.getByRole('button', { name: 'Hold to land' })
  await control.focus()
  await page.keyboard.down('Space')
  await page.locator('.landing-control.aligned').waitFor()
  await page.keyboard.up('Space')
  await page.getByLabel('Airline name').waitFor()
}

export async function finishJob(page, name) {
  const control = page.getByRole('button', { name, exact: true })
  await control.focus()
  await page.keyboard.down('Space')
  await page.waitForFunction(() => document.querySelector('.ramp-control.aligned'))
  await page.keyboard.up('Space')
  await control.waitFor({ state: 'hidden' })
}

export async function hireFirstDriver(page) {
  await finishJob(page, 'Drive shuttle to gate A1')
  await finishJob(page, 'Drive shuttle to gate A1')
  await finishJob(page, 'Take off')
  await page.locator('.gate-desk .objective').filter({ hasText: 'Hire Sofia' }).click()
  await page.getByRole('button', { name: /^Hire Sofia/ }).click()
}
