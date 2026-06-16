import { Navbar } from "@/components/layout/Navbar";

/** Layout for the main application surface (with top navigation). */
export default function MainLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <>
      <Navbar />
      <main>{children}</main>
    </>
  );
}
