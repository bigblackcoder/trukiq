import React from "react";
import {
  APIProvider,
  Map,
  AdvancedMarker,
  Pin,
} from "@vis.gl/react-google-maps";
import { MapPin, Truck } from "lucide-react";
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

  // Default to Los Angeles if no telemetry data
  const position = telemetryData
    ? { lat: telemetryData.location_lat, lng: telemetryData.location_lng }
    : { lat: 34.0522, lng: -118.2437 };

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
                  glyphColor="#ffffff"
                >
                  <Truck className="w-4 h-4" />
                </Pin>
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
            Los Angeles, CA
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
