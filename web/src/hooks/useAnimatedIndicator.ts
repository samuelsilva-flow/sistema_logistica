import { useEffect, useRef, useState } from "react";

/**
 * Custom hook for managing animated menu indicator
 * Tracks the position of the active menu item and animates the indicator
 *
 * @param activeMenu - The currently active menu item ID
 * @returns Object containing indicator styles and menu refs
 */
export function useAnimatedIndicator(activeMenu: string) {
  // State to store the calculated position and height of the indicator
  const [indicatorStyle, setIndicatorStyle] = useState<{
    top?: number;
    height?: number;
  }>({});

  // Ref object to store references to all menu item elements
  // This allows us to measure their positions dynamically
  const menuRefs = useRef<Record<string, HTMLElement | null>>({});

  // Effect runs whenever the active menu changes
  // Calculates the new position for the animated indicator
  useEffect(() => {
    const activeElement = menuRefs.current[activeMenu];

    if (activeElement) {
      // Get the position and dimensions of the active menu item
      const { offsetTop, offsetHeight } = activeElement;

      // Update the indicator style to match the active item's position
      setIndicatorStyle({
        top: offsetTop + 23,
        height: offsetHeight + 2,
      });
    }
  }, [activeMenu]);

  return { indicatorStyle, menuRefs };
}
