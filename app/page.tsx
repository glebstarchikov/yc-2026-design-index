import App from "@/components/App";
import { designs, stats } from "@/lib/data";
import { rules } from "@/lib/rules";

export default function Page() {
  return <App designs={designs} stats={stats} rules={rules} />;
}
