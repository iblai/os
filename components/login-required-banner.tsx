import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

type LoginRequiredBannerProps = {
  message: string;
  actionLabel: string;
  onAction: () => void;
  className?: string;
};

export function LoginRequiredBanner({
  message,
  actionLabel,
  onAction,
  className,
}: LoginRequiredBannerProps) {
  return (
    <div
      className={cn(
        'flex w-full flex-wrap items-center justify-center gap-3 rounded-md border border-[#C6D4FF] bg-[#EFF4FF] px-4 py-3 text-sm text-[#1C3F7C] shadow-sm',
        className,
      )}
      role="status"
      aria-live="polite"
    >
      <p className="font-medium">{message}</p>
      <Button type="button" size="sm" variant="outline" onClick={onAction}>
        {actionLabel}
      </Button>
    </div>
  );
}
