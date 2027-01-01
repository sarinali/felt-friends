export function modelLink(slug: string) {
  return {
    href: `https://github.com/sarinali/felt-friends/blob/main/sources/${encodeURIComponent(slug)}.blend`,
    label: '3D model on GitHub',
  }
}
