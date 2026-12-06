import React from "react";
import { Smartphone } from "lucide-react";

export interface AppConfig {
  /**
   * Primary app title displayed across Navbar, Footer, and Header (English)
   */
  appName: string;

  /**
   * Primary app title in Arabic (Optional)
   */
  appNameAr?: string;

  /**
   * Subtitle or tagline (e.g., Device Repairs & Service)
   */
  appSubtitle: string;

  /**
   * Subtitle or tagline in Arabic (Optional)
   */
  appSubtitleAr?: string;

  /**
   * Optional image URL for logo (e.g. "/client-logo.png" or "https://example.com/logo.png")
   * If left empty or undefined, default Icon component will be rendered.
   */
  logoUrl?: string;

  /**
   * Default React Icon component to render when logoUrl is not provided
   */
  logoIcon: React.ComponentType<{ className?: string; style?: React.CSSProperties }>;

  /**
   * Copyright footer text
   */
  copyrightText: string;

  /**
   * Copyright footer text in Arabic (Optional)
   */
  copyrightTextAr?: string;
}

/**
 * ============================================================================
 * CLIENT BRANDING CONFIGURATION
 * ============================================================================
 * Change the values below to easily customize the application logo & name
 * for different clients/venues.
 */
export const appConfig: AppConfig = {
  appName: "Phone Repair Center",
  appNameAr: "مركز صيانة الهواتف",
  appSubtitle: "Device Repairs & Service",
  appSubtitleAr: "صيانة وإصلاح الهواتف",
  logoUrl: "", // e.g. "/logo.png" if using custom logo image
  logoIcon: Smartphone,
  copyrightText: "Phone Repair Center",
  copyrightTextAr: "مركز صيانة الهواتف",
};

export function applyVenueBranding(venue: { nameEn: string; nameAr: string; logoUrl?: string }) {
  appConfig.appName = venue.nameEn;
  appConfig.appNameAr = venue.nameAr;
  appConfig.copyrightText = venue.nameEn;
  appConfig.copyrightTextAr = venue.nameAr;
  appConfig.logoUrl = venue.logoUrl;

  const favicon = document.querySelector<HTMLLinkElement>('link[rel="icon"]');
  if (favicon && venue.logoUrl) favicon.href = venue.logoUrl;
}

/**
 * Helper component to render either custom logo image (if logoUrl is set) or icon logo
 */
export const AppLogo: React.FC<{ className?: string; iconClassName?: string; style?: React.CSSProperties }> = ({
  className = "w-10 h-10 rounded-xl bg-indigo-600 border border-indigo-400/40 flex items-center justify-center text-white shadow-lg shadow-slate-500/20 overflow-hidden",
  iconClassName = "w-6 h-6 text-white",
  style,
}) => {
  if (appConfig.logoUrl) {
    return (
      <img
        src={appConfig.logoUrl}
        alt={appConfig.appName}
        className={`${className} object-contain`}
        style={style}
      />
    );
  }

  const IconComponent = appConfig.logoIcon;
  return (
    <div className={className} style={style}>
      <IconComponent className={iconClassName} />
    </div>
  );
};
