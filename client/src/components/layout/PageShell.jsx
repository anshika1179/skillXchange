import Navbar from './Navbar';
import Footer from './Footer';

export default function PageShell({ children }) {
  return (
    <div className="flex min-h-screen flex-col bg-offwhite text-charcoal">
      <Navbar />
      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-8">{children}</main>
      <Footer />
    </div>
  );
}
