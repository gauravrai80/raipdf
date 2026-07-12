import { MetadataRoute } from 'next'

export default function sitemap(): MetadataRoute.Sitemap {
  const baseUrl = process.env.NEXT_PUBLIC_APP_URL || 'https://raipdf.netlify.app'

  // All 29 PDF tools
  const tools = [
    "add-images", "add-text", "annotate", "chat", "compress", "document-scanner", "edit", 
    "enhance", "excel-to-pdf", "extract-pages", "images-to-pdf", "merge", "ocr", 
    "organize", "page-numbers", "pdf-to-jpg",
    "pdf-to-word", "ppt-to-pdf", "protect", "remove-pages", "repair", 
    "rotate", "sign", "split", "summarize", "translate", "unlock", 
    "watermark", "word-to-pdf", "zip-creator"
  ]

  const toolRoutes = tools.map((tool) => ({
    url: `${baseUrl}/tools/${tool}`,
    lastModified: new Date(),
    changeFrequency: 'weekly' as const,
    priority: 0.8,
  }))

  return [
    {
      url: `${baseUrl}`,
      lastModified: new Date(),
      changeFrequency: 'weekly',
      priority: 1,
    },
    {
      url: `${baseUrl}/tools`,
      lastModified: new Date(),
      changeFrequency: 'weekly',
      priority: 0.9,
    },
    {
      url: `${baseUrl}/pricing`,
      lastModified: new Date(),
      changeFrequency: 'monthly',
      priority: 0.7,
    },
    {
      url: `${baseUrl}/faq`,
      lastModified: new Date(),
      changeFrequency: 'monthly',
      priority: 0.7,
    },
    ...toolRoutes,
  ]
}
