import { Redirect, useLocalSearchParams } from "expo-router";

/** Invite links (/rn/join?code=…) open the join screen in the one UI. */
export default function JoinRoute() {
  const { code } = useLocalSearchParams<{ code?: string | string[] }>();
  const value = (Array.isArray(code) ? code[0] : code ?? "").trim();
  return <Redirect href={value ? { pathname: "/demo", params: { join: value } } : "/demo"} />;
}
