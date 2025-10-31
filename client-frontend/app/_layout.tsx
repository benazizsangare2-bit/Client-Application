import { Stack } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { useEffect } from "react";
import "react-native-reanimated";

// Prevent the splash screen from auto-hiding before asset loading is complete.
SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  // const [loaded] = useFonts({
  //   SpaceMono: require("../assets/fonts/SpaceMono-Regular.ttf"),
  // });
  // const segments = useSegments();
  // const router = useRouter();

  // useEffect(() => {
  //   if (loaded) {
  //     SplashScreen.hideAsync();
  //   }
  // }, [loaded]);

  // useEffect(() => {
  //   if (!loaded) return;

  //   const inAuthGroup = segments[0] === "(tabs)";
  //   const isLoginPage = segments[0] === "login";
  //   const isRegistrationPage = segments[0] === "registration";
  //   const istransactionDetail = segments[0] === "transactionDetail";
  //   const isdeposit = segments[0] === "deposit";
  //   const isdeviceManagement = segments[0] === "deviceManagement";
  //   const issettings = segments[0] === "settings";
  //   const iswithdraw = segments[0] === "withdraw";
  //   const isSplashScreen = segments[0] === undefined;

  //   // Only redirect if we're not in any of the allowed pages
  //   if (
  //     !inAuthGroup &&
  //     !isLoginPage &&
  //     !isRegistrationPage &&
  //     !isSplashScreen &&
  //     !istransactionDetail &&
  //     !isdeposit &&
  //     !isdeviceManagement &&
  //     !issettings &&
  //     !iswithdraw
  //   ) {
  //     router.replace("/");
  //   }
  // }, [loaded, segments]);

  // if (!loaded) {
  //   return null;
  // }
  useEffect(() => {
    // Hide the splash screen after a short delay
    // This ensures our React Native splash screen shows properly
    const hideSplash = async () => {
      await SplashScreen.hideAsync();
    };

    // Hide splash screen after a short delay to ensure everything is ready
    const timer = setTimeout(() => {
      hideSplash();
    }, 500);

    return () => clearTimeout(timer);
  }, []);

  return (
    <Stack
      screenOptions={{
        headerTitleStyle: { color: "#fff" },
        headerStyle: {
          backgroundColor: "#00a86b", // Changed to green to match your theme
        },
        headerTintColor: "#fff",
      }}
    >
      <Stack.Screen
        name="index"
        options={{
          headerShown: false,
        }}
      />

      <Stack.Screen name="login" options={{ headerShown: false }} />
      <Stack.Screen name="registration" options={{ headerShown: false }} />
      <Stack.Screen
        name="(tabs)"
        options={{ headerShown: false, headerTitle: "" }}
      />
      <Stack.Screen name="transactionDetail" options={{ headerShown: false }} />
      <Stack.Screen name="deposit" options={{ headerShown: false }} />
      <Stack.Screen name="deviceManagement" options={{ headerShown: false }} />
      <Stack.Screen name="settings" options={{ headerShown: false }} />
      <Stack.Screen name="withdraw" options={{ headerShown: false }} />
    </Stack>
  );
}
