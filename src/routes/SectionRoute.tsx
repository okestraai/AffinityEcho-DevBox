import React from "react";
import { useAuth } from "../hooks/useAuth";
import { GeoRestricted } from "../components/shared/GeoRestricted";
import { SECTIONS, sectionOpen, type Section } from "../constants/geo";

// Renders a section only when the member's region can use it (the server decides; see /auth/me).
const SectionRoute: React.FC<{ section: Section; children: React.ReactNode }> = ({
  section,
  children,
}) => {
  const { user } = useAuth();
  if (!sectionOpen(user, section)) {
    const label = SECTIONS.find((s) => s.id === section)?.label;
    return <GeoRestricted title={label} />;
  }
  return <>{children}</>;
};

export default SectionRoute;
