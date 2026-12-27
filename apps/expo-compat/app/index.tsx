import { Redirect } from "expo-router";

/** One app UI: every entry opens the 18-screen ZIPPP app. */
export default function Index() {
  return <Redirect href="/demo" />;
}
