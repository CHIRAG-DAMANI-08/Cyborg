import { useState, useEffect } from 'react';
import { Mail, Clock, Globe } from 'lucide-react';
import { toast } from 'sonner';
import { subscribe } from '../api/client';

// Common IANA timezones
const TIMEZONES = [
  'America/New_York',
  'America/Chicago',
  'America/Denver',
  'America/Los_Angeles',
  'America/Toronto',
  'America/Vancouver',
  'Europe/London',
  'Europe/Paris',
  'Europe/Berlin',
  'Europe/Amsterdam',
  'Asia/Tokyo',
  'Asia/Shanghai',
  'Asia/Singapore',
  'Asia/Kolkata',
  'Asia/Dubai',
  'Australia/Sydney',
  'Australia/Melbourne',
  'Pacific/Auckland',
  'UTC',
];

interface SubscribeFormProps {
  onSuccess: () => void;
}

export default function SubscribeForm({ onSuccess }: SubscribeFormProps) {
  const [email, setEmail] = useState('');
  const [deliveryHour, setDeliveryHour] = useState(8);
  const [deliveryMinute, setDeliveryMinute] = useState(0);
  const [timezone, setTimezone] = useState('UTC');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Detect user's timezone on mount
  useEffect(() => {
    try {
      const detected = Intl.DateTimeFormat().resolvedOptions().timeZone;
      if (TIMEZONES.includes(detected)) {
        setTimezone(detected);
      }
    } catch {
      // Keep default UTC
    }
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!email.trim()) {
      toast.error('Please enter your email');
      return;
    }

    setIsSubmitting(true);

    try {
      await subscribe({
        email: email.trim(),
        deliveryHour,
        deliveryMinute,
        timezone,
      });
      onSuccess();
    } catch (error: any) {
      const message = error?.response?.data?.error || 'Failed to subscribe';
      toast.error(message);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4 max-w-md" data-testid="subscribe-form">
      {/* Email Input */}
      <div className="relative">
        <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" strokeWidth={1.5} />
        <input
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="your@email.com"
          className="w-full bg-black border border-border text-foreground pl-10 pr-4 py-3 font-mono text-sm focus:outline-none focus:border-primary transition-colors"
          data-testid="email-input"
          required
        />
      </div>

      {/* Time Selection */}
      <div className="flex gap-3">
        <div className="flex-1 relative">
          <Clock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" strokeWidth={1.5} />
          <select
            value={deliveryHour}
            onChange={(e) => setDeliveryHour(parseInt(e.target.value, 10))}
            className="w-full bg-black border border-border text-foreground pl-10 pr-4 py-3 font-mono text-sm focus:outline-none focus:border-primary appearance-none cursor-pointer"
            data-testid="hour-select"
          >
            {Array.from({ length: 24 }, (_, i) => (
              <option key={i} value={i}>
                {String(i).padStart(2, '0')}:00
              </option>
            ))}
          </select>
        </div>

        <select
          value={deliveryMinute}
          onChange={(e) => setDeliveryMinute(parseInt(e.target.value, 10))}
          className="bg-black border border-border text-foreground px-4 py-3 font-mono text-sm focus:outline-none focus:border-primary appearance-none cursor-pointer"
          data-testid="minute-select"
        >
          <option value={0}>:00</option>
          <option value={15}>:15</option>
          <option value={30}>:30</option>
          <option value={45}>:45</option>
        </select>
      </div>

      {/* Timezone Selection */}
      <div className="relative">
        <Globe className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" strokeWidth={1.5} />
        <select
          value={timezone}
          onChange={(e) => setTimezone(e.target.value)}
          className="w-full bg-black border border-border text-foreground pl-10 pr-4 py-3 font-mono text-sm focus:outline-none focus:border-primary appearance-none cursor-pointer"
          data-testid="timezone-select"
        >
          {TIMEZONES.map((tz) => (
            <option key={tz} value={tz}>
              {tz.replace(/_/g, ' ')}
            </option>
          ))}
        </select>
      </div>

      {/* Submit Button */}
      <button
        type="submit"
        disabled={isSubmitting}
        className="w-full bg-primary text-primary-foreground hover:bg-primary/90 disabled:bg-primary/50 rounded-none font-mono uppercase tracking-wider px-6 py-4 text-sm font-bold transition-all active:translate-y-1"
        data-testid="submit-button"
      >
        {isSubmitting ? 'Subscribing...' : 'Get Daily Digest'}
      </button>
    </form>
  );
}
