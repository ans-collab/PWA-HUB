export class AdUtils {
  static getAdFormat(width: number) {
    if (width >= 728) return '728x90'
    if (width >= 468) return '468x60'
    if (width >= 320) return '320x50'

    return null
  }
}
