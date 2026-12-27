import { DemoProvider } from "../src/demo/store";
import { DemoShell } from "../src/demo/shell";

/** The one UI: 18 screens over one store. Screens live in src/demo/screens. */
export default function DemoRoute() {
  return <DemoProvider><DemoShell /></DemoProvider>;
}
