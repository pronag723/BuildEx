import CatalogPage from "./builders/components/CatalogPage";

export const metadata = {
  title: "BuildEx - Find a Minecraft Builder",
  description:
    "A directory of Minecraft builders. Browse portfolios, filter by style, and message builders directly.",
};

export default function HomePage() {
  return <CatalogPage />;
}
