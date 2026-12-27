import { Redirect } from "expo-router";

/** Old browser-return link (zippp-expo-compat:///native-account?check=oauth) opens the one UI, which finishes sign-in. */
export default function NativeAccountRoute() {
  return <Redirect href="/demo" />;
}
