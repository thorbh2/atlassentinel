import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faMapLocationDot } from "@fortawesome/free-solid-svg-icons";

/**
 * Logo = ready-made FontAwesome icon (map-location-dot) + plain wordmark.
 * No custom SVG is drawn. Icon source documented in README.
 * https://fontawesome.com/icons/map-location-dot
 */
export function AtlasSentinelLogo({ compact = false }: { compact?: boolean }) {
  return (
    <span className="flex items-center gap-2.5">
      <span className="grid h-9 w-9 place-items-center rounded-md border border-line bg-surface text-primary">
        <FontAwesomeIcon icon={faMapLocationDot} className="h-[18px] w-[18px]" />
      </span>
      {!compact && (
        <span className="leading-tight">
          <span className="block text-[15px] font-semibold tracking-tight text-text">AtlasSentinel</span>
          <span className="block text-[10px] font-semibold uppercase tracking-[0.18em] text-muted">Geospatial Risk Intel</span>
        </span>
      )}
    </span>
  );
}
