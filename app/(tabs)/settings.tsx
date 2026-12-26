import { useAuth, useUser } from '@clerk/expo';
import Constants from 'expo-constants';

import { DeleteAccountRow } from '@/components/delete-account-row';
import { TokenUsage } from '@/components/token-usage';
import { useReadAloud } from '@/lib/speak';
import { Linking, Pressable, ScrollView, Switch, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useState } from 'react';

import { USING_SAMPLE_CONTENT } from '@/lib/content';

export default function SettingsScreen() {
  const insets = useSafeAreaInsets();

  // Local-only for now. Wire these to the backend when push is built: Apple
  // requires a recorded opt-in before marketing notifications are sent.
  const [newRecipes, setNewRecipes] = useState(false);
  const [weeklyPicks, setWeeklyPicks] = useState(false);

  return (
    <ScrollView
      className="flex-1 bg-white dark:bg-neutral-950"
      contentContainerStyle={{ paddingTop: insets.top + 8, paddingBottom: 40 }}>
      <Text className="mb-6 px-4 text-3xl font-bold text-neutral-900 dark:text-neutral-50">
        Settings
      </Text>

      <Section title="AI extractions">
        <TokenUsage />
      </Section>

      <CookingSection />

      <Section title="Notifications">
        <ToggleRow
          label="New recipes"
          hint="A push when something new is published"
          value={newRecipes}
          onChange={setNewRecipes}
        />
        <ToggleRow
          label="Weekly picks"
          hint="One roundup on Sunday mornings"
          value={weeklyPicks}
          onChange={setWeeklyPicks}
        />
        <Note>
          Not connected yet. These switches need an APNs key and a backend that stores the opt-in
          before they do anything.
        </Note>
      </Section>

      <AccountSection />

      <Section title="About">
        <Row label="Version" hint={Constants.expoConfig?.version ?? '1.0.0'} />
        <Row
          label="Content source"
          hint={USING_SAMPLE_CONTENT ? 'Bundled sample recipes' : 'Live API'}
        />
        <Pressable onPress={() => Linking.openURL('https://www.mytastytoks.com')}>
          <Row label="Website" hint="mytastytoks.com" />
        </Pressable>
      </Section>
    </ScrollView>
  );
}

// Build-time constant, so the branch below never changes between renders.
const CLERK_ENABLED = Boolean(process.env.EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY);

/**
 * Clerk's hooks throw when no ClerkProvider is mounted, which is the case when
 * the app runs on bundled sample recipes. Pick the component, never the hook.
 */
function AccountSection() {
  return CLERK_ENABLED ? <ClerkAccountSection /> : <SampleAccountSection />;
}

function SampleAccountSection() {
  return (
    <Section title="Account">
      <Row label="Signed out" hint="Running on sample recipes" />
    </Section>
  );
}

function ClerkAccountSection() {
  const { user } = useUser();
  const { isSignedIn, signOut } = useAuth();

  if (!isSignedIn) {
    return (
      <Section title="Account">
        <Row label="Signed out" hint="Not connected" />
      </Section>
    );
  }

  return (
    <Section title="Account">
      <Row label="Signed in as" hint={user?.primaryEmailAddress?.emailAddress ?? '—'} />
      <Pressable onPress={() => signOut()} accessibilityRole="button">
        <View className="border-b border-neutral-100 px-4 py-3 dark:border-neutral-800">
          <Text className="text-base text-brand">Sign out</Text>
        </View>
      </Pressable>
      <DeleteAccountRow />
    </Section>
  );
}

function CookingSection() {
  const { enabled, setEnabled } = useReadAloud();

  return (
    <Section title="Cooking">
      <ToggleRow
        label="Read steps aloud"
        hint="Speaks each step as you reach it in cook mode"
        value={enabled}
        onChange={setEnabled}
      />
      <Note>
        Voice commands are switched on with the microphone button inside cook mode, so the
        microphone is never listening unless you ask it to.
      </Note>
    </Section>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <View className="mb-8">
      <Text className="mb-2 px-4 text-xs uppercase tracking-wide text-neutral-400">{title}</Text>
      <View className="border-t border-neutral-100 dark:border-neutral-800">{children}</View>
    </View>
  );
}

function Row({ label, hint }: { label: string; hint?: string }) {
  return (
    <View className="flex-row items-center justify-between border-b border-neutral-100 px-4 py-3 dark:border-neutral-800">
      <Text className="text-base text-neutral-900 dark:text-neutral-50">{label}</Text>
      {hint ? <Text className="text-sm text-neutral-400">{hint}</Text> : null}
    </View>
  );
}

function ToggleRow({
  label,
  hint,
  value,
  onChange,
}: {
  label: string;
  hint: string;
  value: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <View className="flex-row items-center justify-between border-b border-neutral-100 px-4 py-3 dark:border-neutral-800">
      <View className="flex-1 pr-4">
        <Text className="text-base text-neutral-900 dark:text-neutral-50">{label}</Text>
        <Text className="text-xs text-neutral-400">{hint}</Text>
      </View>
      <Switch value={value} onValueChange={onChange} />
    </View>
  );
}

function Note({ children }: { children: React.ReactNode }) {
  return <Text className="px-4 pt-2 text-xs text-neutral-400">{children}</Text>;
}
