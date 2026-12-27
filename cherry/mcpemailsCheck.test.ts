// Drives the built Cherry Studio with its own smoke-test fixture (isolated profile, no account)
// and takes the pictures. CHECK_SIDE is "before" (their main) or "after" (their main + our commit).
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

import { chromium, type ElectronApplication, type Page } from '@playwright/test'

import { dismissOnboarding } from '../regression/helpers/navigation'
import { expect, test } from './fixtures/electron.fixture'

const side = process.env.CHECK_SIDE === 'before' ? 'before' : 'after'
const shots = process.env.CHECK_SHOTS ?? '/tmp/cherry-shots'
const openedLinksFile = '/tmp/cherry-opened-links.txt'
const NAME = '@cherry/mcpemails'
const ADDRESS = 'https://mcpemails.com/api/mcp'

// The heading above the built-in list tells which language is on screen.
const languages = [
  { tag: 'en', code: 'en-US', heading: 'MCP Servers' },
  { tag: 'zh', code: 'zh-CN', heading: 'MCP 服务器' }
]

mkdirSync(shots, { recursive: true })

// state and code_challenge belong to one sign-in attempt; the logs are public, so leave them out.
const redact = (link: string) => link.replace(/(state|code_challenge)(=|%3D)(?:(?!&|%26).)+/g, '$1$2(left out)')
const openedLinks = () =>
  existsSync(openedLinksFile) ? readFileSync(openedLinksFile, 'utf8').split('\n').filter(Boolean) : []

function report(title: string, value: unknown) {
  const text = typeof value === 'string' ? value : JSON.stringify(value, null, 2)
  console.log(`\n=== ${side}: ${title}\n${text}`)
  const file = `facts-${title.replace(/[^a-z0-9]+/gi, '-').toLowerCase()}.txt`
  writeFileSync(join(shots, file), text + '\n')
}

async function shoot(page: Page, name: string) {
  await page.mouse.move(700, 8)
  await page.evaluate(() => document.fonts.ready.then(() => undefined))
  await page.waitForTimeout(500)
  await page.screenshot({ path: join(shots, `${side}-${name}.png`), animations: 'disabled', scale: 'css' })
}

async function setLanguage(page: Page, code: string) {
  await page.evaluate((value) => window.api.preference.setMultiple({ 'app.language': value as 'en-US' }), code)
}

async function prepare(app: ElectronApplication, page: Page) {
  await page.evaluate(async () => {
    await window.api.preference.setMultiple({
      'app.language': 'en-US',
      'app.onboarding.provider_setup.status': 'skipped',
      'app.privacy.data_collection.enabled': false,
      'ui.theme_mode': 'light' as never
    })
  })
  await app.evaluate(({ BrowserWindow }) => {
    const main = BrowserWindow.getAllWindows().find((window) =>
      /\/windows\/main\/index\.html/.test(window.webContents.getURL())
    )
    main?.unmaximize()
    main?.setContentSize(1280, 800)
  })
  await page.reload()
  await expect.poll(() => page.evaluate(() => `${window.innerWidth}x${window.innerHeight}`)).toBe('1280x800')
}

async function openBuiltinList(page: Page) {
  await dismissOnboarding(page)
  await page
    .locator('#app-sidebar')
    .getByRole('button', { name: 'Extensions', exact: true })
    .and(page.locator('button'))
    .first()
    .click()
  const marketplace = page.getByTestId('marketplace-page').filter({ visible: true })
  await marketplace.getByTestId('marketplace-type-mcp').click()
  await expect(marketplace.getByText('@cherry/filesystem', { exact: true })).toBeVisible()
  const cards = marketplace.getByTestId('marketplace-card')
  return { marketplace, cards, ours: cards.filter({ has: page.getByText(NAME, { exact: true }) }) }
}

const ourRow = (page: Page) =>
  page.evaluate(async (name) => {
    const response = await window.api.dataApi.request({ id: 'mcpemails-check', method: 'GET', path: '/mcp-servers' })
    return (response.data as { items: Record<string, unknown>[] }).items.filter((row) => row.name === name)
  }, NAME)

test('the built-in list in English and Chinese', async ({ electronApp, mainWindow: page }) => {
  test.setTimeout(240_000)
  await prepare(electronApp, page)
  const { marketplace, cards, ours } = await openBuiltinList(page)
  await expect(ours).toHaveCount(side === 'after' ? 1 : 0)

  for (const { tag, code, heading } of languages) {
    await setLanguage(page, code)
    await expect(marketplace.getByRole('heading', { name: heading, exact: true })).toBeVisible()
    await shoot(page, `${tag}-1-list`)
    if (side === 'after') {
      await expect(ours).toBeInViewport({ ratio: 1 })
      await ours.screenshot({ path: join(shots, `${side}-${tag}-1-card.png`), animations: 'disabled' })
    }
    // Is the text cut, how much of it shows, and which picture does each entry have?
    const entries = await cards.evaluateAll((elements) =>
      elements.map((card) => {
        const text = card.querySelector('p') as HTMLElement
        const node = text.firstChild as Text
        const full = node.data
        const bottom = text.getBoundingClientRect().bottom + 1
        const range = document.createRange()
        let shown = full.length
        for (let index = 0; index < full.length; index++) {
          range.setStart(node, index)
          range.setEnd(node, index + 1)
          if (range.getBoundingClientRect().bottom > bottom) {
            shown = index
            break
          }
        }
        const icon = card.querySelector('span[aria-hidden="true"] svg, span[aria-hidden="true"] img')
        const picture = !icon
          ? 'none'
          : icon.tagName.toLowerCase() === 'img'
            ? 'image'
            : (icon.getAttribute('class') ?? 'svg').split(' ').filter((part) => part.startsWith('lucide-')).join(' ') ||
              'svg'
        return `${(card.querySelector('.font-medium') as HTMLElement).innerText} | ${shown}/${full.length} characters shown | ${picture}`
      })
    )
    report(`entries ${tag}`, entries.join('\n'))
  }
})

test('MCPEmails is described, added and off', async ({ electronApp, mainWindow: page }) => {
  test.skip(side === 'before', 'their main has no such entry')
  test.setTimeout(240_000)
  await prepare(electronApp, page)
  const { ours } = await openBuiltinList(page)

  await ours.getByRole('button').first().click()
  const details = page.getByRole('dialog').filter({ hasText: NAME })
  await expect(details).toBeVisible()
  for (const { tag, code } of [languages[1], languages[0]]) {
    await setLanguage(page, code)
    await expect(details.getByRole('button', { name: tag === 'zh' ? `添加: ${NAME}` : `Add: ${NAME}` })).toBeVisible()
    await shoot(page, `${tag}-2-details`)
  }

  await details.getByRole('button', { name: `Add: ${NAME}` }).click()
  await expect(details.getByRole('button', { name: `Configure: ${NAME}` })).toBeVisible()
  const rows = await ourRow(page)
  expect(rows).toHaveLength(1)
  report('stored entry after adding', rows[0])
  expect(rows[0].isActive).toBe(false)
  await expect(page.getByText('Server added successfully')).toBeHidden({ timeout: 20_000 })

  await details.getByRole('button', { name: `Configure: ${NAME}` }).click()
  const view = page.locator('[data-ui~="extensions.view"]:visible')
  await expect(view.locator('#mcp-settings-form input[name="baseUrl"]')).toHaveValue(ADDRESS)
  await expect(view.getByRole('switch').first()).not.toBeChecked()
  for (const { tag, code } of languages) {
    await setLanguage(page, code)
    await expect(view.getByText(tag === 'zh' ? '已禁用' : 'Disabled', { exact: true })).toBeVisible()
    await shoot(page, `${tag}-3-server-off`)
  }
})

test('switching on leads to the MCPEmails sign-in', async ({ electronApp, mainWindow: page }) => {
  test.skip(side === 'before', 'their main has no such entry')
  test.setTimeout(300_000)
  await prepare(electronApp, page)
  const { ours } = await openBuiltinList(page)
  await ours.getByRole('button', { name: `Add: ${NAME}` }).click()
  await ours.getByRole('button', { name: `Configure: ${NAME}` }).click()
  const view = page.locator('[data-ui~="extensions.view"]:visible')
  await expect(view.locator('#mcp-settings-form input[name="baseUrl"]')).toHaveValue(ADDRESS)
  await expect(page.getByText('Server added successfully')).toBeHidden({ timeout: 20_000 })

  const earlier = openedLinks().length
  await view.getByRole('switch').first().click()
  const popup = page.locator('[data-confirm-popup="true"]')
  const signIn = view.getByRole('button', { name: 'Sign in', exact: true })
  await expect(popup.or(signIn).first()).toBeVisible({ timeout: 60_000 })
  await page.waitForTimeout(1500)
  await shoot(page, 'en-4-switched-on')
  report('after switching on', {
    message: (await popup.isVisible()) ? await popup.innerText() : 'no message',
    linksOpened: openedLinks().slice(earlier).map(redact)
  })
  if (await popup.isVisible()) await popup.getByRole('button').last().click()
  await expect(popup).toHaveCount(0)

  await expect(signIn).toBeVisible({ timeout: 30_000 })
  await shoot(page, 'en-5-sign-in-needed')
  await signIn.click()
  await expect.poll(() => openedLinks().length, { timeout: 60_000 }).toBeGreaterThan(earlier)
  await shoot(page, 'en-6-waiting-for-browser')

  const link = openedLinks().at(-1) as string
  const url = new URL(link)
  report('link opened by Sign in', `${redact(link)}\n\n${[...url.searchParams]
    .map(([key, value]) => `${key}: ${key === 'state' || key === 'code_challenge' ? '(left out)' : value}`)
    .join('\n')}`)
  expect(url.origin + url.pathname).toBe('https://mcpemails.com/authorize')
  expect(url.searchParams.get('client_id')).toBe('https://cherryai.com/oauth/client-metadata.json')

  // The same link in a browser that is not signed in. Look only: nothing is typed or clicked.
  const browser = await chromium.launch({ channel: 'chrome' })
  try {
    const lines: string[] = []
    for (const { tag, code } of languages) {
      const context = await browser.newContext({
        locale: code,
        viewport: { width: 1280, height: 800 },
        colorScheme: 'light'
      })
      const visitor = await context.newPage()
      const response = await visitor.goto(link, { waitUntil: 'load' })
      await visitor.waitForLoadState('networkidle', { timeout: 15_000 }).catch(() => undefined)
      const chain: string[] = []
      for (let request = response?.request() ?? null; request; request = request.redirectedFrom()) {
        chain.unshift(`${(await request.response())?.status()} ${redact(request.url())}`)
      }
      lines.push(`[${code}]`, ...chain, `title: ${await visitor.title()}`, '')
      await visitor.screenshot({ path: join(shots, `${side}-${tag}-7-browser-signed-out.png`), animations: 'disabled' })
      await context.close()
    }
    report('what a signed-out browser gets', lines.join('\n'))
  } finally {
    await browser.close()
  }

  await view.getByRole('button', { name: 'Cancel', exact: true }).click()
  await expect(signIn).toBeVisible({ timeout: 30_000 })
})
