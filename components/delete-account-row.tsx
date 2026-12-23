import { useAuth } from '@clerk/expo';
import { useState } from 'react';
import { ActivityIndicator, Alert, Platform, Pressable, Text, View } from 'react-native';

import { deleteAccount } from '@/lib/content';

/**
 * In-app account deletion, required by App Store Review Guideline 5.1.1(v).
 *
 * Two confirmations, because this cannot be undone: a first tap that explains
 * what goes, and a second that carries the destructive action.
 */
export function DeleteAccountRow() {
  const { signOut } = useAuth();
  const [busy, setBusy] = useState(false);

  async function confirm() {
    if (busy) return;

    const first = await ask(
      'Delete your account?',
      'This permanently deletes your account, every recipe you have saved, your bookmarks, meal plans and shopping lists. It cannot be undone.',
      'Continue',
      'Cancel',
    );
    if (!first) return;

    const second = await ask(
      'Last chance',
      'Delete your account and all of its data now?',
      'Delete for ever',
      'Keep my account',
    );
    if (second) run();
  }

  async function run() {
    setBusy(true);
    try {
      await deleteAccount();
      // The session is already dead server-side; clear it locally too.
      await signOut();
    } catch (e) {
      setBusy(false);
      Alert.alert(
        'Could not delete your account',
        e instanceof Error ? e.message : 'Something went wrong. Please try again.',
      );
    }
  }

  return (
    <Pressable
      onPress={confirm}
      disabled={busy}
      accessibilityRole="button"
      accessibilityLabel="Delete account"
      accessibilityHint="Permanently deletes your account and all of your data">
      <View className="flex-row items-center justify-between border-b border-neutral-100 px-4 py-3 dark:border-neutral-800">
        <Text className="text-base text-red-600 dark:text-red-400">Delete account</Text>
        {busy ? <ActivityIndicator /> : null}
      </View>
    </Pressable>
  );
}

/**
 * A yes/no confirmation that works on every platform.
 *
 * Alert.alert is a no-op on React Native Web, which would leave the delete
 * button silently doing nothing in a browser build.
 */
function ask(title: string, body: string, confirmText: string, cancelText: string) {
  if (Platform.OS === 'web') {
    return Promise.resolve(typeof window !== 'undefined' && window.confirm(`${title}\n\n${body}`));
  }

  return new Promise<boolean>((resolve) => {
    Alert.alert(title, body, [
      { text: cancelText, style: 'cancel', onPress: () => resolve(false) },
      { text: confirmText, style: 'destructive', onPress: () => resolve(true) },
    ]);
  });
}
