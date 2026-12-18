import { Foot, Shell } from "@/components/ui";
export default function Site({ children }: { children: React.ReactNode }) { return <Shell>{children}<Foot /></Shell>; }
