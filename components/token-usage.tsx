import { Text, View } from 'react-native';

import { useAsync } from '@/hooks/use-async';
import {
  getTokenUsage,
  MONTHLY_TOKENS,
  TOKENS_PER_EXTRACTION,
  USING_SAMPLE_CONTENT,
} from '@/lib/content';
import { useContentVersion } from '@/lib/revalidate';

/**
 * How much of the monthly AI allowance is left.
 *
 * Tokens are abstract, so the line that matters is how many more TikTok
 * extractions they buy.
 */
export function TokenUsage() {
  // Re-reads after an extraction, which is the only thing that spends tokens.
  const version = useContentVersion();
  const { data, loading, error } = useAsync(getTokenUsage, [version]);

  if (USING_SAMPLE_CONTENT) {
    return <Row>Sign in to see your AI allowance.</Row>;
  }

  if (loading) return <Row>Checking…</Row>;
  if (error || !data) return <Row>Could not load your allowance.</Row>;

  const extractions = Math.floor(data.remaining / TOKENS_PER_EXTRACTION);
  const used = Math.max(0, MONTHLY_TOKENS - data.remaining);
  const fraction = Math.min(1, Math.max(0, data.remaining / MONTHLY_TOKENS));
  const low = extractions <= 3;

  return (
    <View className="px-4 py-3">
      <View className="flex-row items-baseline justify-between">
        <Text className="text-base text-neutral-900 dark:text-neutral-50">
          {extractions} {extractions === 1 ? 'extraction' : 'extractions'} left
        </Text>
        <Text className="text-sm text-neutral-400">
          {data.remaining} of {MONTHLY_TOKENS} tokens
        </Text>
      </View>

      <View className="mt-2 h-1.5 overflow-hidden rounded-full bg-neutral-200 dark:bg-neutral-800">
        <View
          className={`h-1.5 rounded-full ${low ? 'bg-red-500' : 'bg-brand'}`}
          style={{ width: `${fraction * 100}%` }}
        />
      </View>

      <Text className="mt-2 text-xs text-neutral-400">
        {used > 0 ? `${used} used this month. ` : ''}
        Each TikTok extraction costs {TOKENS_PER_EXTRACTION}.
        {data.nextReset ? ` Refills on ${formatDate(data.nextReset)}.` : ''}
      </Text>

      {extractions === 0 ? (
        <Text className="mt-2 text-xs text-red-600 dark:text-red-400">
          You are out of extractions. You can still add recipes by typing them in.
        </Text>
      ) : null}
    </View>
  );
}

function Row({ children }: { children: React.ReactNode }) {
  return (
    <View className="px-4 py-3">
      <Text className="text-sm text-neutral-400">{children}</Text>
    </View>
  );
}

function formatDate(d: Date) {
  // Rendered in UTC to match how the date was worked out; without this the
  // same off-by-one-day shift reappears at display time.
  return d.toLocaleDateString(undefined, { day: 'numeric', month: 'long', timeZone: 'UTC' });
}
