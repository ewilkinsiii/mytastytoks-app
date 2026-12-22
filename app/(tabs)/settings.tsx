import Constants from 'expo-constants';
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

      <Section title="Account">
        <Row label="Sign in" hint="Not built yet — phase 3" />
        <Row label="Delete account" hint="Required by App Store guideline 5.1.1(v)" />
      </Section>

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
