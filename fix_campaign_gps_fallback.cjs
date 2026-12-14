const fs = require('fs');
const appPath = 'C:/VULQ/src/App.tsx';
let app = fs.readFileSync(appPath, 'utf8');

// 1. Çift slash oluşan class hatasını temizle
app = app.replace(/border-amber-700\/70\/45/g, 'border-amber-700/45');

// 2. activeGpsRoute içinde kampanya rotasını güvenli waypoints fallback ile üret
app = app.replace(
  `  const activeGpsRoute = useMemo(() => {
    if (activeBrandCampaign) {
      return brandCampaignToRouteItem(activeBrandCampaign);
    }
    return activeGpsRouteId ? routes.find((r) => r.id === activeGpsRouteId) ?? null : null;
  }, [activeBrandCampaign, activeGpsRouteId, routes]);`,
  `  const activeGpsRoute = useMemo(() => {
    if (activeBrandCampaign) {
      const baseRoute = brandCampaignToRouteItem(activeBrandCampaign);
      const fallbackWaypoints =
        baseRoute && Array.isArray(baseRoute.waypoints) && baseRoute.waypoints.length >= 2
          ? baseRoute.waypoints
          : (routes[0]?.waypoints && routes[0].waypoints.length >= 2
              ? routes[0].waypoints
              : [
                  { lat: 41.0645, lng: 29.0365 },
                  { lat: 41.0892, lng: 29.0684 },
                ]);
      return {
        ...baseRoute,
        waypoints: fallbackWaypoints,
      };
    }
    const found = activeGpsRouteId ? routes.find((r) => r.id === activeGpsRouteId) ?? null : null;
    if (found && (!Array.isArray(found.waypoints) || found.waypoints.length < 2)) {
      return {
        ...found,
        waypoints: [
          { lat: 37.8579, lng: 27.2611 },
          { lat: 37.8742, lng: 27.2815 },
        ],
      };
    }
    return found;
  }, [activeBrandCampaign, activeGpsRouteId, routes]);`
);

fs.writeFileSync(appPath, app, 'utf8');
console.log('FIXED_BRAND_CAMPAIGN_GPS_FALLBACK');
