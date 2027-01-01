// Unpacking adjusts the positions in place. Only hand out copies of cached bytes.
export class ModelCache {
  private readonly entries = new Map<string, ArrayBuffer>()
  private used = 0
  private readonly limit: number

  constructor(limit = 32 * 1024 * 1024) {
    this.limit = limit
  }

  get(file: string) {
    const data = this.entries.get(file)
    if (!data) return
    this.entries.delete(file)
    this.entries.set(file, data)
    return data.slice(0)
  }

  put(file: string, data: ArrayBuffer) {
    this.remove(file)
    if (data.byteLength > this.limit) return
    for (const key of this.entries.keys()) {
      if (this.used + data.byteLength <= this.limit) break
      this.remove(key)
    }
    this.entries.set(file, data.slice(0))
    this.used += data.byteLength
  }

  remove(file: string) {
    this.used -= this.entries.get(file)?.byteLength ?? 0
    this.entries.delete(file)
  }
}
