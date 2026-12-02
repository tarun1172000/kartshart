import { Header } from "@/components/public/Header";
import { Footer } from "@/components/public/Footer";
import { TopBannerAd } from "@/components/public/TopBannerAd";
import connectToDatabase from "@/lib/mongodb";
import { Ad } from "@/models/Ad";

export const revalidate = 60;

export default async function PublicLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  await connectToDatabase();
  const topAd = await Ad.findOne({ placement: "top", status: "active" })
    .sort({ updatedAt: -1 })
    .lean();

  const formattedTopAd = topAd
    ? {
        id: (topAd as any)._id.toString(),
        title: (topAd as any).title,
        imageUrl: (topAd as any).imageUrl,
        targetUrl: (topAd as any).targetUrl,
        altText: (topAd as any).altText || (topAd as any).title,
      }
    : null;

  return (
    <div className="flex flex-col min-h-screen">
      <Header />
      <TopBannerAd initialAd={formattedTopAd} />
      <main className="flex-1">{children}</main>
      <Footer />
    </div>
  );
}
