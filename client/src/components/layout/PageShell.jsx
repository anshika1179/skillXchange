import Navbar from './Navbar';
import Footer from './Footer';

export default function PageShell({ children, full = false, footer = true }) {
  return (
    <div className="flex min-h-screen w-full flex-col bg-offwhite text-ink">
      <Navbar />
      <main className={full ? 'w-full flex-1' : 'wrap w-full flex-1'}>{children}</main>
      {footer && <Footer />}
    </div>
  );
}
