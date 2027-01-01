import credits from './produce-credits.json'

const rows = credits.toSorted((a, b) => a.name.localeCompare(b.name, 'en'))
const dialog = document.querySelector<HTMLDialogElement>('#credits-dialog')!
const search = document.querySelector<HTMLInputElement>('#credits-search')!
const list = document.getElementById('credits-list')!
function link(label: string, url: string) {
  const a = document.createElement('a')
  a.href = url
  a.textContent = label
  a.target = '_blank'
  a.rel = 'noopener'
  return a
}
function licenseLink(license: string) {
  return link(
    license,
    license === 'CC0'
      ? 'https://creativecommons.org/publicdomain/zero/1.0/'
      : 'https://creativecommons.org/licenses/by/4.0/',
  )
}
function filter() {
  const query = search.value.toLowerCase().trim()
  const matches = rows.filter((r) =>
    [r.name, r.title, r.artist, r.site, r.license].join(' ').toLowerCase().includes(query),
  )
  document.getElementById('credits-count')!.textContent = matches.length
    ? matches.length + ' of ' + rows.length + ' characters'
    : 'No matches. Try another name.'
  list.replaceChildren(
    ...matches.map((r) => {
      const li = document.createElement('li')
      const name = document.createElement('strong')
      name.textContent = r.name
      li.append(name)
      if (r.earlier) li.append('Felt Friends created the current shape. Earlier model · ')
      li.append(link(r.title, r.url), ' by ' + r.artist)
      if (r.license !== 'Original') li.append(' · ', licenseLink(r.license))
      const details = document.createElement('small')
      details.textContent = [r.site, r.note].filter(Boolean).join(' · ')
      li.append(details)
      return li
    }),
  )
  list.scrollTop = 0
}
document.getElementById('credits-open')!.onclick = () => {
  search.value = ''
  filter()
  dialog.showModal()
}
document.getElementById('credits-close')!.onclick = () => dialog.close()
dialog.addEventListener('keydown', (e) => {
  e.stopPropagation()
  if (e.key === 'Escape') {
    e.preventDefault()
    dialog.close()
  }
})
search.oninput = filter
document.getElementById('picker')!.addEventListener('selection', (event) => {
  if (!(event instanceof CustomEvent) || !Array.isArray(event.detail)) return
  const selected = rows.filter((r) => event.detail.includes(r.name))
  const panel = document.getElementById('credit')!
  panel.hidden = !selected.length
  panel.replaceChildren(
    ...selected.map((r) => {
      const row = document.createElement('div')
      row.append(
        link(r.name, r.url),
        r.earlier ? ' · Earlier model by ' : ' by ',
        r.artist,
        ' · ',
        licenseLink(r.license),
      )
      return row
    }),
  )
})
