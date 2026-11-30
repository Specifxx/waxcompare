import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { SoftSideNav } from "@/components/SideNav";
import { listedSetCodes } from "@/lib/data";
import { navGroups } from "@/lib/nav";
import { REGIONS, X_DEFAULT_REGION } from "@/lib/regions";

// The pages with no region of their own (the landing page, About, the blog, the legal pages) get the whole navigation too (owner,
// 2026-10-28): the header and, from xl, the sidebar, for the visitor's region (built for the default one on the server).
// The menus get the default region's listed sets, as a region page's do ([region]/layout.tsx): without them they linked every
// sport, maker and set, and a dozen had no product in the US and 404'd (the crawl audit, 2026-11-30). A failed read links every
// set, as before.
export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const listed = await listedSetCodes(REGIONS[X_DEFAULT_REGION].market).catch(() => null);
  return (
    <>
      <Header region={null} listed={listed} />
      <div className="mx-auto flex w-full max-w-shell flex-1">
        <SoftSideNav built={X_DEFAULT_REGION} groups={navGroups(X_DEFAULT_REGION, undefined, listed)} />
        <main id="main" className="min-w-0 flex-1">
          {children}
        </main>
      </div>
      <Footer region={null} listed={listed} />
    </>
  );
}
