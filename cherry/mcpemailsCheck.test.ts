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

// Every test runs once per language, in an app that was started in that language.
const languages = [
  {
    tag: 'en',
    code: 'en-US',
    extensions: 'Extensions',
    heading: 'MCP Servers',
    add: 'Add',
    added: 'Server added successfully',
    configure: 'Configure',
    disabled: 'Disabled',
    signIn: 'Sign in',
    cancel: 'Cancel'
  },
  {
    tag: 'zh',
    code: 'zh-CN',
    extensions: '扩展',
    heading: 'MCP 服务器',
    add: '添加',
    added: '服务器添加成功',
    configure: '配置',
    disabled: '已禁用',
    signIn: '去授权',
    cancel: '取消'
  }
]
type Language = (typeof languages)[number]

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

async function openBuiltinList(app: ElectronApplication, page: Page, language: Language) {
  await page.evaluate(async (code) => {
    await window.api.preference.setMultiple({
      'app.language': code as never,
      'app.onboarding.provider_setup.status': 'skipped',
      'app.privacy.data_collection.enabled': false,
      'ui.theme_mode': 'light' as never
    })
  }, language.code)
  await app.evaluate(({ BrowserWindow }) => {
    const main = BrowserWindow.getAllWindows().find((window) =>
      /\/windows\/main\/index\.html/.test(window.webContents.getURL())
    )
    main?.unmaximize()
    main?.setContentSize(1280, 800)
  })
  const marketplace = page.getByTestId('marketplace-page').filter({ visible: true })
  const cards = marketplace.getByTestId('marketplace-card')
  const card = (name: string) => cards.filter({ has: page.getByText(name, { exact: true }) })
  const hasLogo = (name: string) =>
    card(name)
      .locator('img')
      .evaluateAll((images) => images.some((image) => (image as HTMLImageElement).naturalWidth > 0))

  // Two entries load their logo from whichever of four web services answers first. That fails now and
  // then, on their main too. Try again, so that before and after differ only by our entry.
  for (let attempt = 1; ; attempt++) {
    await page.reload()
    await expect.poll(() => page.evaluate(() => `${window.innerWidth}x${window.innerHeight}`)).toBe('1280x800')
    await dismissOnboarding(page)
    await page
      .locator('#app-sidebar')
      .getByRole('button', { name: language.extensions, exact: true })
      .and(page.locator('button'))
      .first()
      .click()
    await marketplace.getByTestId('marketplace-type-mcp').click()
    await expect(marketplace.getByRole('heading', { name: language.heading, exact: true })).toBeVisible()
    await page.waitForTimeout(5000)
    const missing: string[] = []
    for (const name of ['@cherry/flomo', '@cherry/nowledge-mem']) if (!(await hasLogo(name))) missing.push(name)
    if (missing.length === 0) break
    console.log(`${language.tag}, attempt ${attempt}: no logo loaded for ${missing.join(', ')}`)
    if (attempt === 5) break
    await page.evaluate(() => {
      for (const key of Object.keys(localStorage)) {
        if (/^(failed_favicon_|favicon_src_)/.test(key)) localStorage.removeItem(key)
      }
    })
  }
  return { cards, ours: card(NAME) }
}

const ourRow = (page: Page) =>
  page.evaluate(async (name) => {
    const response = await window.api.dataApi.request({ id: 'mcpemails-check', method: 'GET', path: '/mcp-servers' })
    return (response.data as { items: Record<string, unknown>[] }).items.filter((row) => row.name === name)
  }, NAME)

for (const language of languages) {
  const { tag, code } = language

  test(`${tag}: the built-in list`, async ({ electronApp, mainWindow: page }) => {
    test.setTimeout(180_000)
    const { cards, ours } = await openBuiltinList(electronApp, page, language)
    await expect(ours).toHaveCount(side === 'after' ? 1 : 0)
    await shoot(page, `${tag}-1-list`)
    if (side === 'after') {
      await expect(ours).toBeInViewport({ ratio: 1 })
      await ours.screenshot({ path: join(shots, `${side}-${tag}-1-card.png`), animations: 'disabled' })
    }
    // Is the text cut, how much of it shows, and which picture does each entry have?
    const entries = await cards.evaluateAll((elements) =>
      elements.map((element) => {
        const text = element.querySelector('p') as HTMLElement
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
        const icon = element.querySelector('span[aria-hidden="true"] svg, span[aria-hidden="true"] img')
        const picture = !icon
          ? 'none'
          : icon.tagName.toLowerCase() === 'img'
            ? 'logo image'
            : (icon.getAttribute('class') ?? '')
                .split(' ')
                .filter((part) => part.startsWith('lucide-'))
                .join(' ') || 'logo svg'
        return `${(element.querySelector('.font-medium') as HTMLElement).innerText} | ${shown}/${full.length} characters shown | ${picture}`
      })
    )
    report(`entries ${tag}`, entries.join('\n'))
  })

  test(`${tag}: MCPEmails is described, added and off`, async ({ electronApp, mainWindow: page }) => {
    test.skip(side === 'before', 'their main has no such entry')
    test.setTimeout(180_000)
    const { ours } = await openBuiltinList(electronApp, page, language)

    await ours.getByRole('button').first().click()
    const details = page.getByRole('dialog').filter({ hasText: NAME })
    const add = details.getByRole('button', { name: `${language.add}: ${NAME}` })
    await expect(add).toBeVisible()
    await shoot(page, `${tag}-2-details`)

    await add.click()
    const configure = details.getByRole('button', { name: `${language.configure}: ${NAME}` })
    await expect(configure).toBeVisible()
    const rows = await ourRow(page)
    expect(rows).toHaveLength(1)
    const { toolSettings, ...entry } = rows[0] as { toolSettings: Record<string, { autoApprove: boolean }> } & Record<
      string,
      unknown
    >
    const asks = Object.entries(toolSettings).filter(([, setting]) => setting.autoApprove === false)
    report(`stored entry ${tag}`, { ...entry, toolsThatAskFirst: asks.map(([name]) => name).sort() })
    expect(entry.isActive).toBe(false)
    expect(asks.map(([name]) => name).sort()).toEqual([
      'automation',
      'calendar_cancel',
      'calendar_confirm',
      'calendar_create',
      'calendar_reschedule',
      'calendar_rsvp',
      'calendar_update',
      'card_automation',
      'contact_confirm',
      'contact_create',
      'contact_delete',
      'contact_update',
      'draft',
      'draft_editor_hide',
      'draft_editor_save',
      'email_compose',
      'email_delete',
      'email_organize',
      'email_save_to_cloud',
      'email_search_and_move',
      'folder',
      'inbox_memory_update',
      'inbox_review_discard',
      'inbox_review_finish',
      'inbox_review_start',
      'inbox_shortcut_remove',
      'inbox_shortcut_save',
      'inbox_shortcut_use',
      'reminder',
      'schedule',
      'signature_set',
      'subscriptions_cleanup',
    ])
    await expect(page.getByText(language.added)).toBeHidden({ timeout: 20_000 })

    await configure.click()
    const view = page.locator('[data-ui~="extensions.view"]:visible')
    await expect(view.locator('#mcp-settings-form input[name="baseUrl"]')).toHaveValue(ADDRESS)
    await expect(view.getByRole('switch').first()).not.toBeChecked()
    await expect(view.getByText(language.disabled, { exact: true })).toBeVisible()
    await shoot(page, `${tag}-3-server-off`)
  })

  test(`${tag}: switching on and Sign in lead to MCPEmails`, async ({ electronApp, mainWindow: page }) => {
    test.skip(side === 'before', 'their main has no such entry')
    test.setTimeout(240_000)
    const { ours } = await openBuiltinList(electronApp, page, language)
    await ours.getByRole('button', { name: `${language.add}: ${NAME}` }).click()
    await ours.getByRole('button', { name: `${language.configure}: ${NAME}` }).click()
    const view = page.locator('[data-ui~="extensions.view"]:visible')
    await expect(view.locator('#mcp-settings-form input[name="baseUrl"]')).toHaveValue(ADDRESS)
    await expect(page.getByText(language.added)).toBeHidden({ timeout: 20_000 })

    const earlier = openedLinks().length
    await view.getByRole('switch').first().click()
    const popup = page.locator('[data-confirm-popup="true"]')
    const signIn = view.getByRole('button', { name: language.signIn, exact: true })
    await expect(popup.or(signIn).first()).toBeVisible({ timeout: 60_000 })
    await page.waitForTimeout(1500)
    await shoot(page, `${tag}-4-switched-on`)
    report(`after switching on ${tag}`, {
      message: (await popup.isVisible()) ? (await popup.innerText()).split('\n') : 'no message',
      linksOpened: openedLinks().slice(earlier).map(redact)
    })
    if (await popup.isVisible()) await popup.getByRole('button').last().click()
    await expect(popup).toHaveCount(0)

    await expect(signIn).toBeVisible({ timeout: 30_000 })
    await shoot(page, `${tag}-5-sign-in-needed`)
    await signIn.click()
    await expect.poll(() => openedLinks().length, { timeout: 60_000 }).toBeGreaterThan(earlier)
    await shoot(page, `${tag}-6-waiting-for-browser`)

    const link = openedLinks().at(-1) as string
    const url = new URL(link)
    const parameters = [...url.searchParams].map(
      ([key, value]) => `${key}: ${key === 'state' || key === 'code_challenge' ? '(left out)' : value}`
    )
    report(`link opened by Sign in ${tag}`, [redact(link), '', ...parameters].join('\n'))
    expect(url.origin + url.pathname).toBe('https://mcpemails.com/authorize')
    expect(url.searchParams.get('client_id')).toBe('https://cherryai.com/oauth/client-metadata.json')

    // The same link in a browser that is not signed in. Look only: nothing is typed or clicked.
    const browser = await chromium.launch({ channel: 'chrome' })
    try {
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
      report(`signed-out browser ${tag}`, [...chain, `title: ${await visitor.title()}`].join('\n'))
      await visitor.screenshot({ path: join(shots, `${side}-${tag}-7-browser-signed-out.png`), animations: 'disabled' })
    } finally {
      await browser.close()
    }

    await view.getByRole('button', { name: language.cancel, exact: true }).click()
    await expect(signIn).toBeVisible({ timeout: 30_000 })
  })
}
