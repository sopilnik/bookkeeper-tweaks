// Stands in for Ext JS on the Find and recode fixture: a combo's trigger opens and closes its list in <body> (id: the
// combo's id plus "-boundlist"), an item sets the combo, Prev and Next step the page. Like Ext 4.2, the trigger and the
// item focus the combo's field, and the browser scrolls it into view. Every action Xero would perform
// is appended to data-bt-performed on <html>, and the total is written again after each one, as Ext redraws the
// results. Playwright serializes only a single function, so EXT_STUB_SCRIPT gives the page STUB and the source of every
// function below in one scope; unit tests call installExtStub directly and remove it with the returned function
const STUB = {
  triggerSelector: '.x-form-trigger',
  comboSelector: 'table.x-field',
  itemSelector: 'li.x-boundlist-item',
  itemTag: 'li',
  itemClass: 'x-boundlist-item',
  itemsTag: 'ul',
  listSelector: '.x-boundlist',
  listSuffix: '-boundlist',
  listTag: 'div',
  listClass: 'x-boundlist x-boundlist-floating x-layer',
  pageInputSelector: 'table.page-number input',
  inputSelector: 'input',
  sizeComboClass: 'list-size',
  nextSelector: '.next-button a.x-btn-button',
  previousSelector: '.back-button a.x-btn-button',
  totalSelector: '.x-toolbar-text',
  sizes: [10, 25, 50, 100, 200],
  nextAction: 'next',
  previousAction: 'previous',
  hidden: 'none',
  shown: 'block',
  separator: ' ',
  clickEvent: 'click',
}
const PAGE_FUNCTIONS = [
  sizeText, pageText, itemsList, sizeAction, pageAction, perform, pageInput, position, redraw, showPage, itemTexts,
  toggleList, choose, step, onClick, installExtStub,
]

export const EXT_STUB_SCRIPT = `(() => {
const STUB = ${JSON.stringify(STUB)}
${PAGE_FUNCTIONS.map(String).join('\n')}
installExtStub()
})()`

export function installExtStub(): () => void {
  document.addEventListener(STUB.clickEvent, onClick)

  return () => {
    document.removeEventListener(STUB.clickEvent, onClick)
  }
}

function sizeText(size: number): string {
  return `${size} items per page`
}

function pageText(page: number, pages: number): string {
  return `Page  ${page}  of  ${pages}`
}

function itemsList(texts: string[]): HTMLElement {
  const list = document.createElement(STUB.itemsTag)
  const items = texts.map((text) => {
    const item = document.createElement(STUB.itemTag)

    item.className = STUB.itemClass
    item.textContent = text

    return item
  })

  list.append(...items)

  return list
}

function sizeAction(size: number): string {
  return `size ${size}`
}

function pageAction(page: number): string {
  return `page ${page}`
}

function perform(action: string): void {
  const performed = document.documentElement.dataset.btPerformed

  document.documentElement.dataset.btPerformed = performed ? [performed, action].join(STUB.separator) : action
}

function pageInput(): HTMLInputElement | null {
  return document.querySelector(STUB.pageInputSelector)
}

function position(): number[] {
  const PAGE_OF = /Page\s+(\d+)\s+of\s+(\d+)/
  const match = PAGE_OF.exec(pageInput()?.value ?? '')

  return match ? [Number(match[1]), Number(match[2])] : []
}

function redraw(): void {
  const total = document.querySelector(STUB.totalSelector)

  total?.replaceChildren(total.textContent ?? '')
}

function showPage(page: number): void {
  const input = pageInput()

  if (input) {
    input.value = pageText(page, position()[1])
  }
}

function itemTexts(combo: Element): string[] {
  const pages = Array.from({ length: position()[1] }, (_, index) => pageText(index + 1, position()[1]))

  return combo.classList.contains(STUB.sizeComboClass) ? STUB.sizes.map(sizeText) : pages
}

function toggleList(trigger: Element): void {
  const combo = trigger.closest(STUB.comboSelector)
  const existing = combo ? document.getElementById(combo.id + STUB.listSuffix) : null

  if (!combo) {
    return
  }

  combo.querySelector<HTMLInputElement>(STUB.inputSelector)?.focus()

  if (existing && existing.style.display !== STUB.hidden) {
    existing.style.display = STUB.hidden

    return
  }

  const list = existing ?? document.body.appendChild(document.createElement(STUB.listTag))

  list.id = combo.id + STUB.listSuffix
  list.className = STUB.listClass
  list.replaceChildren(itemsList(itemTexts(combo)))
  list.style.display = STUB.shown
}

function choose(item: Element): void {
  const FIRST_NUMBER = /\d+/
  const list = item.closest<HTMLElement>(STUB.listSelector)
  const combo = list ? document.getElementById(list.id.slice(0, -STUB.listSuffix.length)) : null
  const input = combo?.querySelector<HTMLInputElement>(STUB.inputSelector)
  const number = Number(FIRST_NUMBER.exec(item.textContent ?? '')?.[0])

  if (!list || !combo || !input) {
    return
  }

  input.value = item.textContent ?? ''
  input.focus()
  list.style.display = STUB.hidden
  perform(combo.classList.contains(STUB.sizeComboClass) ? sizeAction(number) : pageAction(number))
  redraw()
}

function step(delta: number, action: string): void {
  showPage(position()[0] + delta)
  perform(action)
  redraw()
}

function onClick(event: Event): void {
  const target = event.target instanceof Element ? event.target : null
  const handlers: [string, (element: Element) => void][] = [
    [STUB.triggerSelector, toggleList],
    [STUB.itemSelector, choose],
    [STUB.nextSelector, () => {
      step(1, STUB.nextAction)
    }],
    [STUB.previousSelector, () => {
      step(-1, STUB.previousAction)
    }],
  ]

  handlers.forEach(([selector, handle]) => {
    const match = target?.closest(selector)

    if (match) {
      handle(match)
    }
  })
}
