import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect } from 'react';
import 'react-native-reanimated';

import { useColorScheme } from '@/components/useColorScheme';
import { AuthProvider } from '../context/AuthContext';
import { CartProvider } from '../context/CartContext';

export {
  // Catch any errors thrown by the Layout component.
  ErrorBoundary,
} from 'expo-router';

export const unstable_settings = {
  // Ensure that reloading on `/modal` keeps a back button present.
  initialRouteName: '(tabs)',
};

// Prevent the splash screen from auto-hiding before asset loading is complete.
try {
  SplashScreen.preventAutoHideAsync().catch(() => {});
} catch (e) {
  // Ignore splash screen errors in release builds
}

export default function RootLayout() {
  useEffect(() => {
    console.log("RootLayout mounted. Hiding splash screen.");
    SplashScreen.hideAsync().catch(err => console.warn("Failed to hide splash screen:", err));
  }, []);

  return <RootLayoutNav />;
}

function RootLayoutNav() {
  const colorScheme = useColorScheme();

  return (
    <AuthProvider>
      <CartProvider>
          <Stack>
            <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
            <Stack.Screen name="auth" options={{ title: 'Login' }} />
            <Stack.Screen name="checkout" options={{ title: 'Place Order' }} />
            <Stack.Screen name="seller" options={{ title: 'My Shop' }} />
            <Stack.Screen name="products/[id]" options={{ title: 'Product' }} />
            <Stack.Screen name="modal" options={{ presentation: 'modal' }} />
          </Stack>
      </CartProvider>
    </AuthProvider>
  );
}
