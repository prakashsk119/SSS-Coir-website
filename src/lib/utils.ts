import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatWhatsAppHref(number: string, message?: string): string {
  const digits = number.replace(/[^\d]/g, '');
  const base = `https://wa.me/${digits}`;
  if (!message) return base;
  return `${base}?text=${encodeURIComponent(message)}`;
}

export function generateReferenceCode(prefix = 'SSS'): string {
  const date = new Date();
  const y = date.getFullYear().toString().slice(-2);
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  const rand = Math.random().toString(36).substring(2, 6).toUpperCase();
  return `${prefix}-${y}${m}${d}-${rand}`;
}

export function csvEscape(value: unknown): string {
  const str = Array.isArray(value) ? value.join('; ') : String(value ?? '');
  const escaped = str.replace(/"/g, '""');
  return `"${escaped}"`;
}
