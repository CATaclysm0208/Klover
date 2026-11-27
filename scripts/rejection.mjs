import fs from 'node:fs'
import puppeteer from 'puppeteer-core'

const BASE = 'http://127.0.0.1:5173'
const SHOTS = '/tmp/klover-shots'
fs.mkdirSync(SHOTS, { recursive: true })
const PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
  'base64'
)
const PHOTO = '/tmp/klover-work.png'
fs.writeFileSync(PHOTO, PNG)

const failures = []
function check(name, ok, detail = '') {
  if (ok) console.log('ok', name)
  else {
    console.error('FAIL', name, detail)
    failures.push(`${name} ${detail}`)
  }
}

const browser = await puppeteer.launch({
  executablePath: '/usr/local/bin/google-chrome',
  headless: true,
  env: { ...process.env, TZ: 'Asia/Shanghai' },
  args: ['--no-sandbox', '--disable-dev-shm-usage']
})

async function boot(path = '/', setup) {
  const context = await browser.createBrowserContext()
  const page = await context.newPage()
  const errors = []
  page.on('pageerror', err => errors.push(String(err)))
  page.on('console', msg => {
    if (msg.type() === 'error') errors.push(msg.text())
  })
  page.on('response', res => {
    if (res.status() >= 400) errors.push(`${res.status()} ${res.url()}`)
  })
  await page.evaluateOnNewDocument(setup || (() => {}))
  await page.goto(BASE + path, { waitUntil: 'networkidle0' })
  return { page, errors, context }
}

async function done(session) {
  await session.context.close()
}

async function clickText(page, label) {
  const clicked = await page.evaluate(name => {
    const el = [...document.querySelectorAll('button, a')].find(node => node.textContent.trim() === name)
    if (!el) return false
    el.click()
    return true
  }, label)
  if (!clicked) throw new Error(`missing control: ${label}`)
}

async function escapeTake(page) {
  await page.waitForSelector('h1')
  await page.focus('.voice-pill')
  await page.keyboard.press(' ')
  await page.waitForFunction(() => document.querySelector('.voice-pill')?.dataset.state === 'listening')
  await page.keyboard.press('Escape')
  await waitText(page, "Didn't count.")
}

async function text(page) {
  return page.evaluate(() => document.body.innerText)
}

async function waitText(page, snippet, ms = 5000) {
  await page.waitForFunction(s => document.body.innerText.includes(s), { timeout: ms }, snippet)
}

const NOTE = 'Mitochondria make energy the cell can use. Glucose breaks down, and that is what the mitochondria uses.'
const MISS = 'The mitochondria makes energy the cell can use.'

async function paste(page) {
  await page.waitForSelector('textarea')
  await page.type('textarea', NOTE)
  await page.evaluate(() => [...document.querySelectorAll('button')].find(b => b.textContent.trim() === 'Save').click())
  await waitText(page, 'Mitochondria')
}

async function teachMiss(page) {
  await page.goto(BASE + '/bot', { waitUntil: 'networkidle0' })
  await page.waitForSelector('#reteach')
  await page.click('#reteach', { clickCount: 3 })
  await page.type('#reteach', MISS)
  await page.evaluate(() => [...document.querySelectorAll('button')].find(b => b.textContent.includes('Teach it back')).click())
  await waitText(page, 'glucose')
}

const empty = await boot('/')
await waitText(empty.page, 'Pick a mark and a date')
check('home empty', (await text(empty.page)).includes('Paste something and teach it back'))
check('home errors quiet', empty.errors.length === 0, empty.errors.join('\n'))
await empty.page.setViewport({ width: 390, height: 844 })
await empty.page.screenshot({ path: `${SHOTS}/home-phone.png` })
await empty.page.setViewport({ width: 1280, height: 800 })
await empty.page.screenshot({ path: `${SHOTS}/home-desktop.png` })

const routes = [
  ['/notes', 'Paste the bit you don\'t want to reread twice.'],
  ['/bot', 'Paste a note first.'],
  ['/gaps', 'No gaps yet. Teach something back and the holes land here.'],
  ['/stack', 'Paste a note to make the stack.'],
  ['/cards', 'Paste a note to make the stack.'],
  ['/quiz', 'Paste a note and this quiz writes itself.'],
  ['/match', 'This needs a note with at least four terms.'],
  ['/plan', 'Where does this grade live?'],
  ['/progress', 'Nothing counted yet.'],
  ['/house', 'Locked.'],
  ['/time', 'Screen time is a hard-mode rule.'],
  ['/difficulty', 'Gaps come back now.']
]
for (const [path, snippet] of routes) {
  await empty.page.goto(BASE + path, { waitUntil: 'networkidle0' })
  const body = await text(empty.page)
  check(`empty ${path}`, body.includes(snippet), body.slice(0, 180))
  check(`no cataclysm ${path}`, !/cataclysm/i.test(body))
  check(`no amazing ${path}`, !/amazing/i.test(body))
}
check('stack unmounted', (await empty.page.goto(BASE + '/stack', { waitUntil: 'networkidle0' })) && (await empty.page.$('.stack')) === null)
const stackHtml = await empty.page.content()
check('no unsplash empty', !stackHtml.includes('unsplash'))
await done(empty)

const loading = await boot('/', () => { window.__kloverLoadDelay = 8000 })
for (const path of ['/', '/notes', '/bot', '/gaps', '/stack', '/cards', '/quiz', '/match', '/plan', '/progress', '/house', '/difficulty', '/time']) {
  if (path !== '/') await loading.page.goto(BASE + path, { waitUntil: 'domcontentloaded' })
  const bone = await loading.page.waitForSelector('.bone', { timeout: 3000 }).catch(() => null)
  check(`loading ${path}`, Boolean(bone))
}
await done(loading)

const errorsPage = await boot('/')
await waitText(errorsPage.page, 'Pick a mark')
const messages = {
  '/': "Your home didn't load",
  '/notes': "That note didn't save",
  '/bot': "That reteach didn't save",
  '/gaps': "Gaps didn't load",
  '/stack': "The stack didn't load",
  '/cards': "The cards didn't load",
  '/quiz': "The quiz didn't load",
  '/match': "The match didn't load",
  '/plan': "The plan didn't save",
  '/progress': "Progress didn't load",
  '/house': "The house didn't load",
  '/difficulty': "Difficulty didn't save",
  '/time': "That proof didn't save"
}
for (const [path, snippet] of Object.entries(messages)) {
  const id = path === '/' ? 'home' : path.slice(1)
  await errorsPage.page.goto(BASE + path, { waitUntil: 'networkidle0' })
  await errorsPage.page.evaluate(screen => window.__klover.forcePhase(screen, 'error'), id)
  await waitText(errorsPage.page, snippet)
  const retry = await errorsPage.page.evaluate(() => [...document.querySelectorAll('button')].some(b => b.textContent.trim() === 'Retry'))
  check(`error ${id}`, retry)
  await errorsPage.page.evaluate(screen => window.__klover.retry(screen), id)
}
await done(errorsPage)

const loop = await boot('/notes')
await paste(loop.page)
await teachMiss(loop.page)
const missBody = await text(loop.page)
check('names the miss', missBody.includes('You skipped what happens to the glucose.'))
check('names the right part', missBody.includes('You said mitochondria make energy the cell can use.'))
check('checked label', missBody.includes('Checked against the points in this note.'))
check('no amazing on feedback', !/amazing/i.test(missBody))
await loop.page.goto(BASE + '/gaps', { waitUntil: 'networkidle0' })
await waitText(loop.page, 'Mitochondria')
const gapState = await loop.page.evaluate(() => window.__klover.getState().gaps[0])
check('middle due now', Math.abs(gapState.dueAt - Date.now()) < 15000, String(gapState.dueAt))
check('middle redeems 0', gapState.redeemsLeft === 0)
check('middle no redeem line', !(await text(loop.page)).includes('Redeem'))
await loop.page.goto(BASE + '/time', { waitUntil: 'networkidle0' })
check('middle no timer', (await text(loop.page)).includes('Screen time is a hard-mode rule.'))
await loop.page.screenshot({ path: `${SHOTS}/gaps-desktop.png` })
await done(loop)

const easy = await boot('/difficulty')
await waitText(easy.page, 'Difficulty')
const bounds = await easy.page.$eval('[aria-label="Easy deadline in days"]', el => ({
  min: el.getAttribute('aria-valuemin'),
  max: el.getAttribute('aria-valuemax')
})).catch(() => null)
await easy.page.evaluate(() => [...document.querySelectorAll('button')].find(b => b.textContent.trim() === 'Easy').click())
const easyBounds = await easy.page.$eval('[aria-label="Easy deadline in days"]', el => ({
  min: el.getAttribute('aria-valuemin'),
  max: el.getAttribute('aria-valuemax'),
  now: el.getAttribute('aria-valuenow')
}))
check('cannot set 1', easyBounds.min === '2' && easyBounds.max === '7' && Number(easyBounds.now) >= 2, JSON.stringify(easyBounds))
check('slider has no volume svg', (await easy.page.$$eval('.elastic-slider svg', nodes => nodes.length)) === 0)
await easy.page.evaluate(() => [...document.querySelectorAll('button')].find(b => b.textContent.trim() === 'Use this').click())
await easy.page.goto(BASE + '/notes', { waitUntil: 'networkidle0' })
await paste(easy.page)
const dues = []
for (let i = 0; i < 5; i++) {
  await teachMiss(easy.page)
  const gap = await easy.page.evaluate(() => window.__klover.getState().gaps[0])
  dues.push({ redeems: gap.redeemsLeft, due: gap.dueAt })
}
check('new easy gap two days', dues[0].redeems === 3 && dues[0].due >= Date.now() + 36 * 3600 * 1000, JSON.stringify(dues[0]))
check('counted fail spends and moves', dues[1].redeems === 2 && dues[1].due > dues[0].due + 24 * 3600 * 1000)
check('fourth spending miss does not move', dues[3].redeems === 0 && dues[4].redeems === 0 && dues[4].due === dues[3].due, JSON.stringify(dues))
const beforeCancel = await easy.page.evaluate(() => {
  const s = window.__klover.getState()
  return { redeems: s.gaps[0].redeemsLeft, due: s.gaps[0].dueAt, streak: s.streak, proofs: s.proofs.length }
})
await escapeTake(easy.page)
const afterCancel = await easy.page.evaluate(() => {
  const s = window.__klover.getState()
  return { redeems: s.gaps[0].redeemsLeft, due: s.gaps[0].dueAt, streak: s.streak, gaps: s.gaps.length, rooms: s.roomsUnlocked }
})
check('cancel spends nothing', afterCancel.redeems === beforeCancel.redeems && afterCancel.due === beforeCancel.due)
check('cancel does not add a gap', afterCancel.gaps === 1)
check('streak only from counted reteach', afterCancel.streak >= 1)
check('cancel did not unlock the window', afterCancel.rooms.window === false)
await easy.page.goto(BASE + '/progress', { waitUntil: 'networkidle0' })
await waitText(easy.page, 'Progress')
check('progress counts the reteach', !(await text(easy.page)).includes('Nothing counted yet.'))
await done(easy)

const cancel = await boot('/notes')
await paste(cancel.page)
await cancel.page.goto(BASE + '/bot', { waitUntil: 'networkidle0' })
await cancel.page.waitForSelector('.voice-pill')
const before = await cancel.page.evaluate(() => ({ gaps: window.__klover.getState().gaps.length, streak: window.__klover.getState().streak }))
await escapeTake(cancel.page)
const after = await cancel.page.evaluate(() => window.__klover.getState())
check('fresh cancel writes nothing', after.gaps.length === before.gaps && after.streak === 0 && after.countedMs === 0)
check('desk from the note only', after.roomsUnlocked.desk === true && after.roomsUnlocked.lamp === false)
await done(cancel)

const hard = await boot('/difficulty')
await waitText(hard.page, 'Difficulty')
await hard.page.evaluate(() => [...document.querySelectorAll('button')].find(b => b.textContent.trim() === 'Hard').click())
const hardBounds = await hard.page.$eval('[aria-label="Screen-time budget in minutes"]', el => ({
  min: el.getAttribute('aria-valuemin'),
  max: el.getAttribute('aria-valuemax')
}))
check('hard slider range', hardBounds.min === '15' && hardBounds.max === '120', JSON.stringify(hardBounds))
check('hard slider text icons', (await text(hard.page)).includes('15') && (await text(hard.page)).includes('120'))
await hard.page.evaluate(() => [...document.querySelectorAll('button')].find(b => b.textContent.trim() === 'Use this').click())
await hard.page.goto(BASE + '/time', { waitUntil: 'networkidle0' })
await waitText(hard.page, 'Start Instagram')
check('no password', (await hard.page.$('input[type=password]')) === null)
check('no voice on clock', (await hard.page.$('.voice-pill')) === null)
await hard.page.evaluate(() => [...document.querySelectorAll('button')].find(b => b.textContent.trim() === 'Start Instagram').click())
await hard.page.waitForFunction(() => window.__klover.getState().timer.running)
const startedAt = await hard.page.evaluate(() => window.__klover.getState().timer.startedAt)
await hard.page.evaluate(start => {
  window.__klover.markHidden(true)
  window.__kloverNow = () => start + 31 * 60 * 1000
  window.__klover.sync()
}, startedAt)
await waitText(hard.page, 'Instagram is at 0.')
check('away copy', (await text(hard.page)).includes('The clock kept going while this page was closed.'))
check('lock is a sheet', (await hard.page.$('.sheet')) !== null)
check('no pause', !(await text(hard.page)).includes('Pause'))
await hard.page.setViewport({ width: 390, height: 844 })
await hard.page.screenshot({ path: `${SHOTS}/lock-phone.png` })
await hard.page.goto(BASE + '/difficulty', { waitUntil: 'networkidle0' })
await waitText(hard.page, 'Difficulty')
await clickText(hard.page, 'Easy')
await waitText(hard.page, 'The lock stays until midnight or until you show the work.')
await clickText(hard.page, 'Use this')
const switched = await hard.page.evaluate(() => window.__klover.getState())
check('switch keeps the lock', switched.plan.difficulty === 'easy' && switched.timer.locked === true && switched.timer.running === false)
check('switch copy while lock is up', (await text(hard.page)).includes('The lock stays until midnight or until you show the work.'))
await hard.page.goto(BASE + '/time', { waitUntil: 'networkidle0' })
await waitText(hard.page, 'Instagram is at 0.')
await hard.page.evaluate(() => { delete window.__kloverNow })
await clickText(hard.page, 'Show the work')
const submitDisabled = await hard.page.evaluate(() => [...document.querySelectorAll('button')].find(b => b.textContent.includes('Submit the proof')).disabled)
check('text alone cannot submit', submitDisabled === true)
await hard.page.type('#explain', "I'm on problem 4 of the quadratic set, finishing the factoring step.")
const stillDisabled = await hard.page.evaluate(() => [...document.querySelectorAll('button')].find(b => b.textContent.includes('Submit the proof')).disabled)
check('explanation without photo stays disabled', stillDisabled === true)
await clickText(hard.page, 'Math')
const input = await hard.page.$('input[type=file]')
await input.uploadFile(PHOTO)
await hard.page.waitForSelector('.proof-photo')
await hard.page.evaluate(() => [...document.querySelectorAll('button')].find(b => b.textContent.includes('Submit the proof')).click())
await waitText(hard.page, 'Saved. This is the proof.')
const afterProof = await hard.page.evaluate(() => window.__klover.getState())
check('one block granted', afterProof.proofs.length === 1 && afterProof.proofs[0].grantedMinutes === 30)
check('lock cleared idle', afterProof.timer.locked === false && afterProof.timer.running === false)
check('not banked', afterProof.timer.budgetMinutes === 30)
await done(hard)

const motion = await boot('/notes')
await motion.page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }])
await paste(motion.page)
await teachMiss(motion.page)
check('reduced reteach', (await text(motion.page)).includes('glucose'))
await motion.page.goto(BASE + '/difficulty', { waitUntil: 'networkidle0' })
await motion.page.evaluate(() => [...document.querySelectorAll('button')].find(b => b.textContent.trim() === 'Hard').click())
await motion.page.evaluate(() => [...document.querySelectorAll('button')].find(b => b.textContent.trim() === 'Use this').click())
await motion.page.goto(BASE + '/time', { waitUntil: 'networkidle0' })
await motion.page.evaluate(() => [...document.querySelectorAll('button')].find(b => b.textContent.startsWith('Start ')).click())
const start2 = await motion.page.evaluate(() => window.__klover.getState().timer.startedAt)
await motion.page.evaluate(start => {
  window.__kloverNow = () => start + 31 * 60 * 1000
  window.__klover.sync()
}, start2)
await waitText(motion.page, 'is at 0.')
await motion.page.evaluate(() => { delete window.__kloverNow })
await motion.page.evaluate(() => [...document.querySelectorAll('button')].find(b => b.textContent.trim() === 'Show the work').click())
await motion.page.type('#explain', "I'm on problem 4 of the quadratic set, finishing the factoring step.")
await motion.page.evaluate(() => [...document.querySelectorAll('button')].find(b => b.textContent.trim() === 'Math').click())
await (await motion.page.$('input[type=file]')).uploadFile(PHOTO)
await motion.page.waitForSelector('.proof-photo')
await motion.page.evaluate(() => [...document.querySelectorAll('button')].find(b => b.textContent.includes('Submit the proof')).click())
await waitText(motion.page, 'Saved. This is the proof.')
check('reduced photo unlock', true)
await done(motion)

const plain = await boot('/notes')
await paste(plain.page)
await plain.page.evaluateOnNewDocument(() => {
  window.__plainSeen = []
  const tick = () => {
    const value = document.querySelector('[data-plain]')?.getAttribute('data-plain')
    if (value && window.__plainSeen.at(-1) !== value) window.__plainSeen.push(value)
    setTimeout(tick, 16)
  }
  setTimeout(tick, 0)
})
await plain.page.goto(BASE + '/bot', { waitUntil: 'networkidle0' })
await plain.page.waitForFunction(() => (window.__plainSeen || []).includes('settled'))
const firstSeen = await plain.page.evaluate(() => window.__plainSeen)
check('plain scramble first visit', firstSeen[0] === 'live', JSON.stringify(firstSeen))
await plain.page.waitForFunction(() => document.querySelector('[data-plain]')?.getAttribute('data-plain') === 'settled')
await plain.page.reload({ waitUntil: 'networkidle0' })
await plain.page.waitForSelector('[data-plain]')
const second = await plain.page.$eval('[data-plain]', el => el.getAttribute('data-plain'))
check('plain scramble once', second === 'settled')
await plain.page.goto(BASE + '/stack', { waitUntil: 'networkidle0' })
check('stack mounted for notes', (await plain.page.$('.stack')) !== null)
check('stack has no unsplash', !(await plain.page.content()).includes('unsplash'))
await plain.page.goto(BASE + '/cards', { waitUntil: 'networkidle0' })
await waitText(plain.page, 'Flashcards')
await clickText(plain.page, 'I had it')
await waitText(plain.page, 'Show the answer first.')
await clickText(plain.page, 'Not yet')
await waitText(plain.page, 'Not yet. It is back in the gaps.')
check('cards stack mounted', (await plain.page.$('.stack')) !== null)
await plain.page.goto(BASE + '/plan', { waitUntil: 'networkidle0' })
await waitText(plain.page, 'Where does this grade live?')
await clickText(plain.page, 'AP')
await waitText(plain.page, 'What mark are you going for?')
await clickText(plain.page, 'AP 4')
await waitText(plain.page, 'By when?')
await clickText(plain.page, 'End of this semester')
await waitText(plain.page, 'What do you want by then?')
await plain.page.type('textarea', 'Explain the fuel line without looking.')
await clickText(plain.page, 'Next')
await waitText(plain.page, 'How should Klover explain?')
await clickText(plain.page, 'Show me')
await waitText(plain.page, 'How hard is the clock?')
check('plan has not started a timer', (await plain.page.evaluate(() => window.__klover.getState().timer.running)) === false)
await clickText(plain.page, 'Middle')
await clickText(plain.page, 'See the summary')
await waitText(plain.page, 'Use this plan')
check('summary names the mark', (await text(plain.page)).includes('4'))
await clickText(plain.page, 'Use this plan')
await plain.page.waitForFunction(() => window.__klover.getState().plan.completed)
check('plan saved middle', (await plain.page.evaluate(() => window.__klover.getState().plan.difficulty)) === 'middle')
await plain.page.goto(BASE + '/progress', { waitUntil: 'networkidle0' })
check('progress screen', (await text(plain.page)).includes('Progress'))
await plain.page.goto(BASE + '/house', { waitUntil: 'networkidle0' })
check('house has no unsplash', !(await plain.page.content()).includes('unsplash'))
await plain.page.setViewport({ width: 1280, height: 800 })
await plain.page.screenshot({ path: `${SHOTS}/house-desktop.png` })
await plain.page.setViewport({ width: 390, height: 844 })
await plain.page.screenshot({ path: `${SHOTS}/house-phone.png` })
await done(plain)

const nav = await boot('/')
await waitText(nav.page, 'Pick a mark')
const beforeBg = await nav.page.evaluate(() => getComputedStyle(document.body).backgroundColor)
await nav.page.evaluate(() => [...document.querySelectorAll('a')].find(a => a.getAttribute('href') === '/notes').click())
await waitText(nav.page, 'Paste the bit')
const afterBg = await nav.page.evaluate(() => getComputedStyle(document.body).backgroundColor)
const bodySize = await nav.page.evaluate(() => parseFloat(getComputedStyle(document.body).fontSize))
check('body at least 17', bodySize >= 17, String(bodySize))
check('page stays paper', beforeBg === afterBg && beforeBg === 'rgb(243, 238, 228)')
check('nav errors', nav.errors.length === 0, nav.errors.join('\n'))
await done(nav)

await browser.close()
if (failures.length) {
  console.error('\n' + failures.length + ' failed')
  process.exit(1)
}
console.log('\nall rejection checks passed')
