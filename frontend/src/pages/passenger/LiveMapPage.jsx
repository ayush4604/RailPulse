import { useEffect, useState } from 'react';
import { MapContainer, TileLayer, CircleMarker, Popup } from 'react-leaflet';
import { Gauge, MapPin, Clock, RefreshCw, Bell } from 'lucide-react';
import {
  PageHeader,
  LoadingSpinner,
  ErrorMessage,
  StatusBadge,
} from '../../components';
import { railService } from '../../services/railService';

export default function LiveMapPage() {
  const [trains, setTrains] = useState([]);
  const [stations, setStations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadMapData = async () => {
    setLoading(true);
    setError('');
    try {
      const [trainData, stationData] = await Promise.all([
        railService.getTrains(),
        railService.getStations(),
      ]);
      setTrains(trainData);
      setStations(stationData);
    } catch (err) {
      setError(err.message || 'Unable to load network map data.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadMapData();
  }, []);

  const featuredTrain =
    trains.find((t) => t.trainNumber === '12952') || trains[0] || null;
  const upcomingStops =
    featuredTrain?.stops?.filter((s) => s.state !== 'passed') || [];

  const getMarkerColor = (status) => {
    if (status === 'critical_delay') return '#D9534F';
    if (status === 'delayed') return '#E5A12B';
    return '#145A43';
  };

  return (
    <div className="space-y-6">
      <PageHeader
        breadcrumb="Passenger Portal > Live Tracking > 12952 Mumbai Tejas Rajdhani Express"
        title={
          featuredTrain
            ? `${featuredTrain.trainNumber} • ${featuredTrain.origin.name} → ${featuredTrain.destination.name}`
            : 'Live Railway Network Map'
        }
        subtitle="Approaching Surat Junction • Live Satellite Relay"
        actions={
          <button
            type="button"
            onClick={loadMapData}
            className="inline-flex items-center gap-1.5 rounded-md border border-rp-border bg-rp-card px-3 py-2 text-xs font-semibold text-rp-text hover:border-rp-primary hover:text-rp-primary"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Refresh Telemetry
          </button>
        }
      />

      {error && <ErrorMessage message={error} onRetry={loadMapData} />}

      {featuredTrain && (
        <div className="grid gap-4 md:grid-cols-3">
          <div className="flex items-center gap-3 rounded-lg border border-rp-border bg-rp-card p-4 shadow-xs">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-emerald-50 text-rp-primary">
              <Gauge className="h-5 w-5" />
            </div>
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-rp-muted">
                Current Speed
              </p>
              <p className="text-xl font-bold text-rp-text tabular-nums">
                {featuredTrain.speedKmph} km/h
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 rounded-lg border border-rp-border bg-rp-card p-4 shadow-xs">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-emerald-50 text-rp-primary">
              <MapPin className="h-5 w-5" />
            </div>
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-rp-muted">
                Next Stop
              </p>
              <p className="text-base font-bold text-rp-text">
                {featuredTrain.nextStation} (PF {featuredTrain.nextStationPlatform})
              </p>
              <p className="text-xs text-rp-primary">
                in {featuredTrain.nextStationDistanceKm} km
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 rounded-lg border border-rp-border bg-rp-card p-4 shadow-xs">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-emerald-50 text-rp-primary">
              <Clock className="h-5 w-5" />
            </div>
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-rp-muted">
                Arriving In
              </p>
              <p className="text-xl font-bold text-rp-text tabular-nums">
                {featuredTrain.nextStationEtaMins} minutes{' '}
                <span className="text-xs font-normal text-rp-muted">
                  ({featuredTrain.nextStationEta})
                </span>
              </p>
            </div>
          </div>
        </div>
      )}

      {loading ? (
        <div className="rounded-lg border border-rp-border bg-rp-card p-6">
          <LoadingSpinner label="Loading railway corridor map..." />
        </div>
      ) : (
        <div className="grid gap-6 lg:grid-cols-3">
          {/* Map & Announcement */}
          <div className="space-y-4 lg:col-span-2">
            <div className="overflow-hidden rounded-xl border border-rp-border bg-rp-card shadow-xs">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-rp-border bg-rp-bg px-4 py-2.5 text-xs">
                <span className="font-semibold text-rp-text">
                  Live Route Tracker
                </span>
                <div className="flex flex-wrap items-center gap-4 text-rp-muted">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-full bg-rp-primary" /> On-Time
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-full bg-rp-warning" /> Delayed
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-full bg-rp-danger" /> Major Delay
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-full bg-rp-secondary" /> Station
                  </span>
                </div>
              </div>

              <div className="h-[440px] w-full">
                <MapContainer
                  center={[21.8, 73.2]}
                  zoom={6}
                  scrollWheelZoom
                  className="h-full w-full"
                >
                  <TileLayer
                    attribution="&copy; OpenStreetMap contributors"
                    url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                  />

                  {stations.map((station) => (
                    <CircleMarker
                      key={station.code}
                      center={station.coordinates}
                      radius={6}
                      pathOptions={{
                        color: '#287D70',
                        fillColor: '#287D70',
                        fillOpacity: 0.75,
                      }}
                    >
                      <Popup>
                        <div className="text-xs">
                          <p className="font-semibold">
                            {station.name} ({station.code})
                          </p>
                          <p>{station.zone}</p>
                          <p>
                            Platforms: {station.platforms} &middot; Avg Delay:{' '}
                            {station.avgDelayMinutes}m
                          </p>
                        </div>
                      </Popup>
                    </CircleMarker>
                  ))}

                  {trains.map((train) => (
                    <CircleMarker
                      key={train.id}
                      center={train.coordinates}
                      radius={8}
                      pathOptions={{
                        color: '#FFFFFF',
                        weight: 2,
                        fillColor: getMarkerColor(train.status),
                        fillOpacity: 0.95,
                      }}
                    >
                      <Popup>
                        <div className="space-y-1 text-xs">
                          <p className="font-semibold">
                            {train.trainNumber} &middot; {train.name}
                          </p>
                          <p>Current: {train.currentStation}</p>
                          <p>
                            Predicted ETA: <strong>{train.predictedEta}</strong>
                          </p>
                          <StatusBadge status={train.status} />
                        </div>
                      </Popup>
                    </CircleMarker>
                  ))}
                </MapContainer>
              </div>
            </div>

            <div className="flex items-start gap-3 rounded-xl border border-rp-border bg-rp-card p-4 shadow-xs">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-rp-primary text-white">
                <Bell className="h-4 w-4" />
              </div>
              <div>
                <p className="text-sm font-semibold text-rp-text">
                  Next Announcement: Surat Junction (ST)
                </p>
                <p className="mt-0.5 text-xs text-rp-muted">
                  Please prepare luggage if deboarding at Surat (scheduled halt 5
                  mins, Platform 1 confirmed).
                </p>
              </div>
            </div>
          </div>

          {/* Upcoming Stations Right Rail */}
          <div className="rounded-xl border border-rp-border bg-rp-card p-5 shadow-xs">
            <div className="flex items-center justify-between border-b border-rp-border pb-3">
              <div>
                <h2 className="text-sm font-semibold text-rp-text">
                  Upcoming Stations
                </h2>
                <p className="text-xs text-rp-muted">
                  Schedule & confirmed platform numbers
                </p>
              </div>
              <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold uppercase text-rp-primary">
                Live
              </span>
            </div>

            <div className="mt-4 space-y-3">
              {upcomingStops.map((stop) => (
                <div
                  key={stop.code}
                  className={`rounded-lg border p-3 ${
                    stop.state === 'current'
                      ? 'border-rp-primary bg-emerald-50/60'
                      : 'border-rp-border bg-rp-bg/40'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <p className="text-sm font-semibold text-rp-text">
                      {stop.name} ({stop.code})
                    </p>
                    {stop.state === 'current' && (
                      <span className="rounded bg-rp-primary px-1.5 py-0.5 text-[10px] font-bold text-white">
                        NEXT
                      </span>
                    )}
                  </div>
                  <p className="mt-1 text-xs text-rp-muted tabular-nums">
                    Expected: <strong className="text-rp-text">{stop.actualOrEta}</strong>{' '}
                    &middot; Sched: {stop.scheduled}
                  </p>
                  <div className="mt-2 flex items-center justify-between text-xs">
                    <span className="rounded border border-rp-border bg-white px-2 py-0.5 font-medium text-rp-text">
                      Platform {stop.platform}
                    </span>
                    <span className="text-rp-muted">{stop.statusText}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
