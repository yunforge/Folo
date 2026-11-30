export function articleText(html: string) {
  const template = document.createElement("template")
  template.innerHTML = html
  template.content.querySelectorAll("script, style, template").forEach((node) => node.remove())
  template.content
    .querySelectorAll("br, p, li, h1, h2, h3, h4, blockquote, div")
    .forEach((node) => {
      node.after(document.createTextNode("\n"))
    })
  return template.content.textContent?.trim() ?? ""
}
