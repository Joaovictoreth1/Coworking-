export function getLegacyCatalogUrl(url: URL): URL | undefined {
    if (url.hash.startsWith('#/') || !new URLSearchParams(url.hash.slice(1)).get('espaco')) {
        return
    }

    const catalog = new URL('catalogo-compacto.html', url)
    catalog.search = url.search
    catalog.hash = url.hash
    return catalog
}
