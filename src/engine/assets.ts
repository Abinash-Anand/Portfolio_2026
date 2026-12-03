/** A content href for a file shipped with the site: root-relative paths get the deployment base. */
export function assetHref(href: string): string {
  return href.startsWith("/") ? `${import.meta.env.BASE_URL}${href.slice(1)}` : href;
}
