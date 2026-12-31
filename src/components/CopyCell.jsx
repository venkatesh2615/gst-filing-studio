import { useState } from 'react';
import { Check, Copy } from 'lucide-react';

export function formatINR(value, decimals = 2) {
  const num = Number(value) || 0;
  return num.toLocaleString('en-IN', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
}

export default function CopyCell({ value, decimals = 2, prefix = '₹', rawCopy = true, className = '' }) {
  const [copied, setCopied] = useState(false);
  const num = Number(value) || 0;
  const display = `${prefix}${formatINR(num, decimals)}`;
  const copyText = rawCopy ? num.toFixed(decimals) : display;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(copyText);
      setCopied(true);
      setTimeout(() => setCopied(false), 1400);
    } catch {
      // Fallback ignored
    }
  };

  return (
    <button
      type="button"
      onClick={handleCopy}
      title={`Click to copy ${copyText}`}
      className={`group inline-flex items-center gap-1.5 rounded-md px-1.5 py-0.5 tabular-nums transition hover:bg-indigo-50 dark:hover:bg-indigo-500/15 ${
        num < -0.005 ? 'text-rose-600 dark:text-rose-400 font-semibold' : ''
      } ${className}`}
    >
      <span>{display}</span>
      {copied ? (
        <Check className="h-3.5 w-3.5 text-emerald-500 shrink-0" />
      ) : (
        <Copy className="h-3 w-3 opacity-0 group-hover:opacity-60 transition shrink-0" />
      )}
    </button>
  );
}
