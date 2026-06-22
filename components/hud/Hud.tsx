"use client";

import { StoreSync } from "@/components/StoreSync";
import { DetailsPanel } from "@/components/ui/DetailsPanel";
import { StatsPanel } from "@/components/ui/StatsPanel";
import { LevelUp } from "@/components/ui/LevelUp";
import { LoadingScreen } from "./LoadingScreen";
import { Nav } from "./Nav";

/** Aggregates the 2D overlays that sit above the persistent 3D canvas. */
export function Hud() {
  return (
    <>
      <StoreSync />
      <LoadingScreen />
      <Nav />
      <DetailsPanel />
      <StatsPanel />
      <LevelUp />
    </>
  );
}
