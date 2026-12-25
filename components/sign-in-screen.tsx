import { useSignIn } from '@clerk/expo/legacy';
import { useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Linking,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

const SIGN_UP_URL = 'https://www.mytastytoks.com';

/**
 * Shown whenever there is no Clerk session.
 *
 * Every recipe route on the API is behind requireAuth and returns only the
 * signed-in user's own recipes, so there is genuinely nothing to show first.
 *
 * The instance's only sign-in strategy is `email_code`: Clerk emails a
 * one-time code. Passwords exist but are set at sign-up and cannot be used to
 * sign in, so this is a two-step flow rather than a password form.
 */
export function SignInScreen() {
  const { signIn, setActive, isLoaded } = useSignIn();
  const insets = useSafeAreaInsets();

  const [step, setStep] = useState<'email' | 'code'>('email');
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function sendCode() {
    if (!isLoaded || !signIn || busy || !email.trim()) return;
    setBusy(true);
    setError(null);

    try {
      const attempt = await signIn.create({ identifier: email.trim() });

      const factor = attempt.supportedFirstFactors?.find(
        (f): f is typeof f & { emailAddressId: string } => f.strategy === 'email_code',
      );
      if (!factor) {
        setError('This account cannot sign in with an emailed code. Sign in on the website.');
        return;
      }

      await signIn.prepareFirstFactor({
        strategy: 'email_code',
        emailAddressId: factor.emailAddressId,
      });

      setCode('');
      setStep('code');
    } catch (e) {
      setError(firstClerkError(e) ?? 'Could not send a code. Check the email address.');
    } finally {
      setBusy(false);
    }
  }

  async function verifyCode() {
    if (!isLoaded || !signIn || busy || code.trim().length < 6) return;
    setBusy(true);
    setError(null);

    try {
      const attempt = await signIn.attemptFirstFactor({
        strategy: 'email_code',
        code: code.trim(),
      });

      if (attempt.status === 'complete') {
        await setActive({ session: attempt.createdSessionId });
        return;
      }

      setError('That did not complete sign-in. Try requesting a new code.');
    } catch (e) {
      setError(firstClerkError(e) ?? 'That code was not accepted.');
    } finally {
      setBusy(false);
    }
  }

  const onEmailStep = step === 'email';
  const canSubmit = isLoaded && !busy && (onEmailStep ? email.trim().length > 0 : code.trim().length >= 6);

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      className="flex-1 bg-white dark:bg-neutral-950">
      <ScrollView
        contentContainerStyle={{
          flexGrow: 1,
          justifyContent: 'center',
          padding: 24,
          paddingTop: insets.top + 24,
        }}
        keyboardShouldPersistTaps="handled">
        <Text className="text-3xl font-bold text-neutral-900 dark:text-neutral-50">
          MyTastyToks
        </Text>
        <Text className="mt-2 text-base text-neutral-500 dark:text-neutral-400">
          {onEmailStep ? 'Sign in to see your recipes.' : `We emailed a code to ${email.trim()}.`}
        </Text>

        {onEmailStep ? (
          <TextInput
            value={email}
            onChangeText={setEmail}
            placeholder="Email"
            placeholderTextColor="#9CA3AF"
            autoCapitalize="none"
            autoComplete="email"
            keyboardType="email-address"
            textContentType="emailAddress"
            onSubmitEditing={sendCode}
            returnKeyType="send"
            accessibilityLabel="Email"
            testID="signin-email"
            className="mt-8 rounded-xl bg-neutral-100 px-4 py-3.5 text-base text-neutral-900 dark:bg-neutral-900 dark:text-neutral-50"
          />
        ) : (
          <TextInput
            value={code}
            onChangeText={setCode}
            placeholder="6-digit code"
            placeholderTextColor="#9CA3AF"
            keyboardType="number-pad"
            autoComplete="one-time-code"
            textContentType="oneTimeCode"
            maxLength={6}
            onSubmitEditing={verifyCode}
            returnKeyType="go"
            accessibilityLabel="Verification code"
            testID="signin-code"
            className="mt-8 rounded-xl bg-neutral-100 px-4 py-3.5 text-center text-2xl tracking-[8px] text-neutral-900 dark:bg-neutral-900 dark:text-neutral-50"
          />
        )}

        {error ? (
          <Text className="mt-3 text-sm text-red-600 dark:text-red-400" accessibilityRole="alert">
            {error}
          </Text>
        ) : null}

        <Pressable
          onPress={onEmailStep ? sendCode : verifyCode}
          disabled={!canSubmit}
          accessibilityRole="button"
          testID="signin-submit"
          className={`mt-6 items-center rounded-xl bg-brand py-4 ${
            canSubmit ? 'active:opacity-80' : 'opacity-40'
          }`}>
          {busy ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text className="text-base font-semibold text-white">
              {onEmailStep ? 'Email me a code' : 'Sign in'}
            </Text>
          )}
        </Pressable>

        {onEmailStep ? (
          <Pressable
            onPress={() => Linking.openURL(SIGN_UP_URL)}
            accessibilityRole="link"
            className="mt-6 items-center">
            <Text className="text-sm text-neutral-500 dark:text-neutral-400">
              No account? Create one at mytastytoks.com
            </Text>
          </Pressable>
        ) : (
          <Pressable
            onPress={() => {
              setStep('email');
              setError(null);
            }}
            accessibilityRole="button"
            className="mt-6 items-center">
            <Text className="text-sm text-neutral-500 dark:text-neutral-400">
              Use a different email, or resend
            </Text>
          </Pressable>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

/** Clerk returns a structured errors array; its messages are user-facing. */
function firstClerkError(e: unknown): string | null {
  const errors = (e as { errors?: { longMessage?: string; message?: string }[] })?.errors;
  if (!Array.isArray(errors) || errors.length === 0) return null;
  return errors[0].longMessage ?? errors[0].message ?? null;
}
