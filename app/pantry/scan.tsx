import Ionicons from '@expo/vector-icons/Ionicons';
import { CameraView, useCameraPermissions, type BarcodeType } from 'expo-camera';
import { Stack, useRouter } from 'expo-router';
import { useRef, useState } from 'react';
import { ActivityIndicator, Linking, Platform, Pressable, Text, View } from 'react-native';

import { lookupBarcode, NotAuthorizedError } from '@/lib/content';

/** The 1D symbologies groceries actually use, plus QR for oddities. */
const BARCODE_TYPES: BarcodeType[] = [
  'ean13',
  'ean8',
  'upc_a',
  'upc_e',
  'code128',
  'code39',
  'qr',
];

export default function ScanScreen() {
  const router = useRouter();
  const [permission, requestPermission] = useCameraPermissions();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // The camera fires continuously; one scan per visit is what we want.
  const handled = useRef(false);

  async function onScanned({ data }: { data: string }) {
    if (handled.current || busy) return;
    const code = data.trim();
    if (code.length < 8) return; // the server rejects anything shorter

    handled.current = true;
    setBusy(true);
    setError(null);

    try {
      const product = await lookupBarcode(code);
      // Straight to the add form, prefilled with whatever came back.
      router.replace({
        pathname: '/pantry/add',
        params: {
          ingredient: product.brand ? `${product.brand} ${product.name}` : product.name,
          category: product.category,
          barcode: code,
        },
      });
    } catch (e) {
      // The raw message is a request path, which means nothing to a cook.
      setError(
        e instanceof NotAuthorizedError
          ? e.message
          : 'Could not look that barcode up. Try again, or type the item in.',
      );
      handled.current = false;
      setBusy(false);
    }
  }

  if (Platform.OS === 'web') {
    return (
      <Centered>
        <Stack.Screen options={{ title: 'Scan' }} />
        <Text className="text-center text-neutral-500">
          Scanning needs the camera, so it only works in the app on a phone. Add the item by hand
          instead.
        </Text>
      </Centered>
    );
  }

  if (!permission) {
    return (
      <Centered>
        <Stack.Screen options={{ title: 'Scan' }} />
        <ActivityIndicator />
      </Centered>
    );
  }

  if (!permission.granted) {
    return (
      <Centered>
        <Stack.Screen options={{ title: 'Scan' }} />
        <Ionicons name="camera-outline" size={36} style={{ color: '#9CA3AF' }} />
        <Text className="mt-4 text-center text-base text-neutral-900 dark:text-neutral-50">
          Camera access is off
        </Text>
        <Text className="mt-1 text-center text-sm text-neutral-500">
          MyTastyToks needs the camera to read a barcode.
        </Text>

        <Pressable
          onPress={() => (permission.canAskAgain ? requestPermission() : Linking.openSettings())}
          accessibilityRole="button"
          className="mt-6 rounded-xl bg-brand px-6 py-3 active:opacity-80">
          <Text className="text-base font-semibold text-white">
            {permission.canAskAgain ? 'Allow the camera' : 'Open Settings'}
          </Text>
        </Pressable>
      </Centered>
    );
  }

  return (
    <View className="flex-1 bg-black">
      <Stack.Screen options={{ title: 'Scan a barcode' }} />

      <CameraView
        style={{ flex: 1 }}
        facing="back"
        barcodeScannerSettings={{ barcodeTypes: BARCODE_TYPES }}
        onBarcodeScanned={busy ? undefined : onScanned}
      />

      <View className="absolute inset-x-0 top-10 items-center px-8">
        <View className="rounded-xl bg-black/60 px-4 py-2">
          <Text className="text-center text-sm text-white">
            {busy ? 'Looking it up…' : 'Point the camera at the barcode'}
          </Text>
        </View>
      </View>

      {/* A frame to aim at: the camera reads the whole view, but people aim anyway. */}
      <View className="absolute inset-x-12 top-1/3 h-36 rounded-2xl border-2 border-white/70" />

      {busy ? (
        <View className="absolute inset-0 items-center justify-center bg-black/40">
          <ActivityIndicator color="#fff" size="large" />
        </View>
      ) : null}

      <View className="absolute inset-x-0 bottom-0 p-6" style={{ paddingBottom: 40 }}>
        {error ? (
          <Text className="mb-3 text-center text-sm text-red-300" accessibilityRole="alert">
            {error}
          </Text>
        ) : null}

        <Pressable
          onPress={() => router.replace('/pantry/add')}
          accessibilityRole="button"
          className="items-center rounded-xl bg-white/90 py-3.5 active:opacity-80">
          <Text className="text-base font-semibold text-neutral-900">Type it in instead</Text>
        </Pressable>
      </View>
    </View>
  );
}

function Centered({ children }: { children: React.ReactNode }) {
  return (
    <View className="flex-1 items-center justify-center bg-white p-8 dark:bg-neutral-950">
      {children}
    </View>
  );
}
