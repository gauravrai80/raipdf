import { Footer } from "@/components/footer";
import { Navbar } from "@/components/navbar";

export default function ToolsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <main className="flex-1 pt-16 w-full max-w-full overflow-x-hidden">{children}</main>
      <Footer />
    </div>
  );
}
