export interface SpillNavController {
  /** Recalculate which navigation items fit after changing the markup or styles. */
  refresh(): void;
  /** Stop observing the root and restore the navigation items to the primary list. */
  destroy(): void;
}

/** Mount responsive overflow navigation on an element with the Spillnav markup. */
export function createSpillNav(root: HTMLElement): SpillNavController;
