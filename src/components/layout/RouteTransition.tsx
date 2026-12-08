import { ViewTransition, type ReactNode } from "react";
const navigation = {
  "nav-forward": "nav-forward",
  "nav-back": "nav-back",
  default: "route-fade",
};
export function RouteTransition({ children }: { children: ReactNode }) {
  return (
    <ViewTransition enter={navigation} exit={navigation} default="none">
      <div className="route-surface">{children}</div>
    </ViewTransition>
  );
}
