export const dynamic = "force-static";

const baseUrl = "https://buildex.builders";

export default function sitemap() {
  const pages = [
    {
      url: baseUrl,
      changeFrequency: "daily",
      priority: 1
    },
    {
      url: `${baseUrl}/community/`,
      changeFrequency: "daily",
      priority: 0.8
    },
    {
      url: `${baseUrl}/about/`,
      changeFrequency: "monthly",
      priority: 0.7
    },
    {
      url: `${baseUrl}/builders/profile/`,
      changeFrequency: "weekly",
      priority: 0.6
    }
  ];
  const legal = ["", "terms/", "privacy/", "community/", "legal-notice/"];
  return pages.concat(legal.map((path) => ({ url: `${baseUrl}/legal/${path}`, changeFrequency: "monthly", priority: 0.4 })));
}
