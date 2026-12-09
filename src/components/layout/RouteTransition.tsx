import { ViewTransition, type ReactNode } from "react";
const navigation = {
  "nav-forward": "nav-forward",
  "nav-back": "nav-back",
  "menu-navigation": "none",
  default: "route-fade",
};
export function RouteTransition({
  children,
  menuPath,
}: {
  children: ReactNode;
  menuPath?: string;
}) {
  return (
    <ViewTransition enter={navigation} exit={navigation} default="none">
      <div className="route-surface" data-menu-page={menuPath}>
        {children}
      </div>
    </ViewTransition>
  );
}
