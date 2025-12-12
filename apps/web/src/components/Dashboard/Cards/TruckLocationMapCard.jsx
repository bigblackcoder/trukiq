import React from "react";
import {
  APIProvider,
  Map,
  AdvancedMarker,
  Pin,
} from "@vis.gl/react-google-maps";
import { MapPin } from "lucide-react";
import { DropdownMenu } from "./DropdownMenu";
import { useGoogleMapsApiKey } from "@/contexts/PublicConfigContext";

export function TruckLocationMapCard({
  telemetryData,
  selectedTruck,
  activeDropdown,
  onDropdownClick,
}) {
  // Access Google Maps API key from context (runtime config)
  const { apiKey: API_KEY, isLoading: isLoadingApiKey } = useGoogleMapsApiKey();

  const hasPosition =
    telemetryData?.location_lat != null &&
    telemetryData?.location_lng != null &&
    Number.isFinite(Number(telemetryData.location_lat)) &&
    Number.isFinite(Number(telemetryData.location_lng));
  const position = hasPosition
    ? { lat: Number(telemetryData.location_lat), lng: Number(telemetryData.location_lng) }
    : null;

  const dropdownOptions = [
    {
      label: "Center on Truck",
      action: () => console.log("Center map on truck"),
    },
    {
      label: "Route History",
      action: () => console.log("Show route history"),
    },
    {
      label: "Nearby Fuel Stations",
      action: () => console.log("Show fuel stations"),
    },
    {
      label: "Fullscreen View",
      action: () => console.log("Open fullscreen map"),
    },
  ];

  return (
    <div className="bg-white rounded-lg shadow-sm border p-6 xl:col-span-2">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center">
          <div className="w-8 h-8 bg-blue-500 rounded-full flex items-center justify-center mr-3">
            <MapPin className="w-4 h-4 text-white" />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-gray-900">
              Truck Location
            </h3>
            <p className="text-xs text-gray-500">
              {selectedTruck?.nickname || "No truck selected"}
            </p>
          </div>
        </div>
        <DropdownMenu
          cardId="truck-location-map"
          options={dropdownOptions}
          activeDropdown={activeDropdown}
          onDropdownClick={onDropdownClick}
        />
      </div>

      <div className="h-80 rounded-lg overflow-hidden border">
        {isLoadingApiKey ? (
          <div className="flex items-center justify-center h-full bg-gray-100">
            <div className="text-center">
              <div className="w-8 h-8 border-2 border-blue-500 border-t-transparent rounded-full animate-spin mx-auto mb-2" />
              <p className="text-sm text-gray-500">Loading map...</p>
            </div>
          </div>
        ) : !position ? (
          <div className="flex items-center justify-center h-full bg-gray-100">
            <div className="text-center">
              <MapPin className="w-8 h-8 text-gray-400 mx-auto mb-2" />
              <p className="text-sm text-gray-600">No live location yet</p>
              <p className="text-xs text-gray-400">
                Connect an ELD integration to see real-time location
              </p>
            </div>
          </div>
        ) : API_KEY ? (
          <APIProvider apiKey={API_KEY}>
            <Map
              style={{ width: "100%", height: "100%" }}
              center={position}
              zoom={12}
              mapId="truck-location-map"
            >
              <AdvancedMarker position={position}>
                <Pin
                  background="#2563EB"
                  borderColor="#ffffff"
                  glyphSrc="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='white'%3E%3Cpath d='M20 8h-3V4H3c-1.1 0-2 .9-2 2v11h2c0 1.66 1.34 3 3 3s3-1.34 3-3h6c0 1.66 1.34 3 3 3s3-1.34 3-3h2v-5l-3-4zM6 18.5c-.83 0-1.5-.67-1.5-1.5s.67-1.5 1.5-1.5 1.5.67 1.5 1.5-.67 1.5-1.5 1.5zm13.5-9l1.96 2.5H17V9.5h2.5zm-1.5 9c-.83 0-1.5-.67-1.5-1.5s.67-1.5 1.5-1.5 1.5.67 1.5 1.5-.67 1.5-1.5 1.5z'/%3E%3C/svg%3E"
                />
              </AdvancedMarker>
            </Map>
          </APIProvider>
        ) : (
          <div className="flex items-center justify-center h-full bg-gray-100">
            <div className="text-center">
              <MapPin className="w-8 h-8 text-gray-400 mx-auto mb-2" />
              <p className="text-sm text-gray-500">Map unavailable</p>
              <p className="text-xs text-gray-400">
                Google Maps API key not configured
              </p>
            </div>
          </div>
        )}
      </div>

      <div className="mt-4 grid grid-cols-2 gap-4 text-sm">
        <div>
          <span className="text-gray-500">Current Speed:</span>
          <span className="ml-2 font-medium text-gray-900">
            {telemetryData ? `${Math.round(telemetryData.speed)} mph` : "--"}
          </span>
        </div>
        <div>
          <span className="text-gray-500">Location:</span>
          <span className="ml-2 font-medium text-gray-900">
            {position ? `${position.lat.toFixed(4)}, ${position.lng.toFixed(4)}` : "--"}
          </span>
        </div>
        <div>
          <span className="text-gray-500">Coordinates:</span>
          <span className="ml-2 font-medium text-gray-900">
            {telemetryData
              ? `${telemetryData.location_lat?.toFixed(4)}, ${telemetryData.location_lng?.toFixed(4)}`
              : "--"}
          </span>
        </div>
        <div>
          <span className="text-gray-500">Grade:</span>
          <span className="ml-2 font-medium text-gray-900">
            {telemetryData
              ? `${telemetryData.grade_percentage?.toFixed(1)}%`
              : "--"}
          </span>
        </div>
      </div>
    </div>
  );
}
