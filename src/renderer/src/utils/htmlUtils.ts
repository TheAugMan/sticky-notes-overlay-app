/**
 * Strip HTML tags from a string to get plain text
 * Used for searching within rich text content
 */
export function stripHtmlTags(html: string): string {
  // Create a temporary div to parse HTML
  const div = document.createElement('div')
  div.innerHTML = html

  // Get text content (automatically strips tags)
  return div.textContent || div.innerText || ''
}

/**
 * Sanitize HTML content to prevent XSS attacks
 * Allows only safe formatting tags
 */
export function sanitizeHtml(html: string): string {
  const div = document.createElement('div')
  div.innerHTML = html

  // Allowed tags for rich text editing
  const allowedTags = new Set(['B', 'STRONG', 'I', 'EM', 'U', 'UL', 'OL', 'LI', 'BR', 'DIV', 'SPAN'])

  const sanitize = (node: Node): void => {
    if (node.nodeType === Node.ELEMENT_NODE) {
      const element = node as HTMLElement

      // Remove disallowed elements
      if (!allowedTags.has(element.tagName)) {
        // Replace with text content
        const textNode = document.createTextNode(element.textContent || '')
        element.parentNode?.replaceChild(textNode, element)
        return
      }

      // Remove all attributes (prevents onclick, onerror, etc.)
      while (element.attributes.length > 0) {
        element.removeAttribute(element.attributes[0].name)
      }

      // Recursively sanitize children
      Array.from(node.childNodes).forEach(sanitize)
    }
  }

  Array.from(div.childNodes).forEach(sanitize)

  return div.innerHTML
}
