import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-obsidian px-6 text-center text-ivory">
      <p className="eyebrow-light">404 · Page Not Found</p>
      <h1 className="mt-4 font-serif text-5xl font-light text-ivory sm:text-6xl">
        Lost among the palms.
      </h1>
      <p className="mt-4 max-w-md text-sm text-sage">
        The page you are looking for could not be found. Return to SSS Coir to explore our coconut coir solutions.
      </p>
      <Link href="/" className="btn-gold mt-8">
        <ArrowLeft className="h-4 w-4" />
        <span>Return Home</span>
      </Link>
    </div>
  );
}
