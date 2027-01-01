export function $(selector: string) {
  const element = document.querySelector<HTMLElement>(selector)
  if (!element) throw Error('Missing ' + selector)
  return element
}

{
  const guide = $('#guide-list')
  const helpButton = $('#guide-toggle')
  function showGuide(open: boolean) {
    guide.hidden = !open
    helpButton.setAttribute('aria-expanded', String(open))
  }
  const roomy = matchMedia('(min-width:1180px) and (min-height:640px)')
  showGuide(roomy.matches)
  roomy.addEventListener('change', () => showGuide(roomy.matches))
  helpButton.onclick = () => {
    expand(false)
    showGuide(Boolean(guide.hidden))
  }
  const picker = $('#picker')
  const toggle = $('#picker-toggle')
  const list = $('#fruit-list')
  const count = $('#count')
  const swatches = $('#swatches')
  function expand(open: boolean) {
    if (open) showGuide(false)
    list.hidden = !open
    update()
    toggle.setAttribute('aria-expanded', String(open))
  }
  toggle.addEventListener('click', () => expand(Boolean(list.hidden)))
  document.addEventListener('pointerdown', (e) => {
    if (
      !list.hidden &&
      e.target instanceof Element &&
      !picker.contains(e.target) &&
      !e.target.closest('#notice, #credit')
    )
      expand(false)
  })
  document.addEventListener('keydown', (e) => {
    if (
      e.key === 'Escape' &&
      !guide.hidden &&
      !(e.target instanceof Element && e.target.matches('input'))
    )
      showGuide(false)
    if (e.key === 'Escape' && !list.hidden) {
      expand(false)
      toggle.focus()
    }
  })
  document.addEventListener('focusin', (e) => {
    if (
      e.target instanceof Element &&
      !picker.contains(e.target) &&
      !e.target.closest('#notice, #credit')
    )
      expand(false)
  })
  function update() {
    const selected = Array.from(list.querySelectorAll<HTMLElement>('[aria-pressed=true]'))
    picker.dispatchEvent(
      new CustomEvent('selection', {
        detail: list.hidden ? [] : selected.map((b) => b.textContent),
      }),
    )
    count.textContent = selected.length + ' / ' + list.childElementCount
    swatches.replaceChildren(
      ...selected.slice(0, 3).map((button) => {
        const dot = document.createElement('i')
        dot.style.background = button.style.getPropertyValue('--fruit')
        return dot
      }),
    )
  }
  new MutationObserver(update).observe(list, {
    childList: true,
    subtree: true,
    attributeFilter: ['aria-pressed'],
  })
}
