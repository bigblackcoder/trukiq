"use client";

/**
 * Live Trip Progress Card
 * Story 9.7: Live Trip Progress View
 *
 * Shows real-time progress during active ELD-detected trips:
 * - Current location on mini-map
 * - Miles completed / remaining
 * - Current fuel % vs predicted
 * - Estimated profit (updating)
 * - ETA to destination
 */

import { useState, useEffect, useCallback } from "react";
import {
  Navigation,
  Fuel,
  Clock,
  MapPin,
  TrendingUp,
  Activity,
  ChevronRight,
  Loader2,
  AlertCircle,
  Gauge,
  Route,
  DollarSign,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

export function LiveTripCard({ onViewDetails }) {
  const [loading, setLoading] = useState(true);
  const [activeTrips, setActiveTrips] = useState([]);
  const [error, setError] = useState(null);
  const [selectedTrip, setSelectedTrip] = useState(null);

  // Poll for active trips every 60 seconds
  useEffect(() => {
    fetchActiveTrips();
    const interval = setInterval(fetchActiveTrips, 60000);
    return () => clearInterval(interval);
  }, []);

  const fetchActiveTrips = async () => {
    try {
      const response = await fetch("/api/integrations/eld/trips?status=in_progress&limit=5");
      const data = await response.json();

      if (data.success) {
        setActiveTrips(data.trips || []);
        if (data.trips?.length > 0 && !selectedTrip) {
          setSelectedTrip(data.trips[0]);
        }
        setError(null);
      }
    } catch (err) {
      console.error("Failed to fetch active trips:", err);
      setError("Failed to load active trips");
    } finally {
      setLoading(false);
    }
  };

  const formatDuration = (startTime) => {
    const start = new Date(startTime);
    const now = new Date();
    const diffMs = now - start;
    const hours = Math.floor(diffMs / (1000 * 60 * 60));
    const minutes = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60));

    if (hours > 0) {
      return `${hours}h ${minutes}m`;
    }
    return `${minutes}m`;
  };

  const formatCurrency = (amount) => {
    if (!amount && amount !== 0) return "$0";
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(amount);
  };

  if (loading) {
    return (
      <Card className="animate-pulse">
        <CardHeader className="pb-3">
          <div className="h-5 bg-slate-200 rounded w-28" />
        </CardHeader>
        <CardContent>
          <div className="h-32 bg-slate-100 rounded" />
        </CardContent>
      </Card>
    );
  }

  // No active trips
  if (activeTrips.length === 0) {
    return (
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-medium flex items-center gap-2">
            <Navigation className="w-4 h-4 text-slate-500" />
            Live Trip
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center py-6">
            <div className="w-12 h-12 bg-slate-100 rounded-full flex items-center justify-center mx-auto mb-3">
              <Route className="w-6 h-6 text-slate-400" />
            </div>
            <p className="text-sm text-slate-600 mb-1">No active trips</p>
            <p className="text-xs text-slate-500">
              Trip tracking starts when ELD detects movement
            </p>
          </div>
        </CardContent>
      </Card>
    );
  }

  const trip = selectedTrip || activeTrips[0];

  return (
    <Card className="border-green-200 bg-gradient-to-br from-green-50 to-white">
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between">
          <CardTitle className="text-sm font-medium flex items-center gap-2">
            <div className="relative">
              <Navigation className="w-4 h-4 text-green-600" />
              <span className="absolute -top-1 -right-1 w-2 h-2 bg-green-500 rounded-full animate-pulse" />
            </div>
            Live Trip
          </CardTitle>
          <Badge variant="outline" className="bg-green-100 text-green-700 border-green-200">
            <Activity className="w-3 h-3 mr-1 animate-pulse" />
            Active
          </Badge>
        </div>
        {activeTrips.length > 1 && (
          <div className="flex gap-1 mt-2">
            {activeTrips.map((t, idx) => (
              <button
                key={t.id}
                onClick={() => setSelectedTrip(t)}
                className={`w-2 h-2 rounded-full transition-colors ${
                  (selectedTrip?.id || activeTrips[0].id) === t.id
                    ? "bg-green-600"
                    : "bg-slate-300 hover:bg-slate-400"
                }`}
              />
            ))}
          </div>
        )}
      </CardHeader>
      <CardContent className="space-y-3">
        {/* Vehicle & Duration */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="font-medium text-slate-800">
              {trip.truckNickname || trip.vehicleName || "Unknown Vehicle"}
            </span>
          </div>
          <div className="flex items-center gap-1 text-sm text-slate-600">
            <Clock className="w-3 h-3" />
            {formatDuration(trip.startTime)}
          </div>
        </div>

        {/* Route Info */}
        {trip.startLocation?.address && (
          <div className="flex items-start gap-2 p-2 bg-white rounded-lg border border-slate-100">
            <MapPin className="w-4 h-4 text-green-600 mt-0.5 flex-shrink-0" />
            <div className="text-sm">
              <p className="text-slate-600 truncate">{trip.startLocation.address}</p>
              {trip.linkedPrediction?.destination && (
                <>
                  <div className="flex items-center gap-1 my-1">
                    <div className="w-0.5 h-3 bg-slate-200 ml-1.5" />
                  </div>
                  <p className="text-slate-800 font-medium truncate">
                    {trip.linkedPrediction.destination}
                  </p>
                </>
              )}
            </div>
          </div>
        )}

        {/* Progress Stats */}
        <div className="grid grid-cols-2 gap-2">
          {/* Miles */}
          <div className="bg-white rounded-lg p-2 border border-slate-100">
            <div className="flex items-center gap-1 text-slate-500 text-xs mb-0.5">
              <Route className="w-3 h-3" />
              Miles
            </div>
            <p className="text-lg font-semibold text-slate-800">
              {trip.metrics?.totalMiles?.toFixed(0) || "--"}
            </p>
          </div>

          {/* Fuel */}
          <div className="bg-white rounded-lg p-2 border border-slate-100">
            <div className="flex items-center gap-1 text-slate-500 text-xs mb-0.5">
              <Fuel className="w-3 h-3" />
              Fuel Used
            </div>
            <p className="text-lg font-semibold text-slate-800">
              {trip.metrics?.calculatedFuelGallons?.toFixed(1) || "--"}
              <span className="text-xs font-normal text-slate-500 ml-0.5">gal</span>
            </p>
          </div>

          {/* Speed/MPG */}
          <div className="bg-white rounded-lg p-2 border border-slate-100">
            <div className="flex items-center gap-1 text-slate-500 text-xs mb-0.5">
              <Gauge className="w-3 h-3" />
              Current MPG
            </div>
            <p className="text-lg font-semibold text-slate-800">
              {trip.metrics?.calculatedMpg?.toFixed(1) || "--"}
            </p>
          </div>

          {/* Predicted Profit (if linked) */}
          <div className="bg-white rounded-lg p-2 border border-slate-100">
            <div className="flex items-center gap-1 text-slate-500 text-xs mb-0.5">
              <DollarSign className="w-3 h-3" />
              Est. Profit
            </div>
            <p className="text-lg font-semibold text-green-600">
              {trip.linkedPrediction?.predictedProfit
                ? formatCurrency(trip.linkedPrediction.predictedProfit)
                : "--"}
            </p>
          </div>
        </div>

        {/* Mini Map Placeholder */}
        {trip.startLocation?.lat && trip.startLocation?.lng && (
          <div className="relative h-24 bg-slate-200 rounded-lg overflow-hidden">
            <div className="absolute inset-0 flex items-center justify-center">
              <img
                src={`https://api.mapbox.com/styles/v1/mapbox/light-v11/static/pin-s+22c55e(${trip.startLocation.lng},${trip.startLocation.lat})/${trip.startLocation.lng},${trip.startLocation.lat},10,0/300x100@2x?access_token=${process.env.NEXT_PUBLIC_MAPBOX_TOKEN || 'pk.placeholder'}`}
                alt="Trip location"
                className="w-full h-full object-cover"
                onError={(e) => {
                  e.target.style.display = 'none';
                }}
              />
              {/* Fallback if map fails */}
              <div className="absolute inset-0 flex items-center justify-center bg-gradient-to-br from-slate-100 to-slate-200">
                <div className="text-center">
                  <Navigation className="w-6 h-6 text-green-500 mx-auto animate-pulse" />
                  <p className="text-xs text-slate-500 mt-1">
                    {trip.startLocation.lat.toFixed(4)}, {trip.startLocation.lng.toFixed(4)}
                  </p>
                </div>
              </div>
            </div>
            {/* Live indicator */}
            <div className="absolute top-2 right-2">
              <span className="flex items-center gap-1 px-2 py-0.5 bg-green-500 text-white text-xs rounded-full">
                <span className="w-1.5 h-1.5 bg-white rounded-full animate-pulse" />
                LIVE
              </span>
            </div>
          </div>
        )}

        {/* View Details Button */}
        <Button
          variant="ghost"
          size="sm"
          className="w-full justify-between text-green-700 hover:text-green-800 hover:bg-green-100"
          onClick={() => onViewDetails ? onViewDetails(trip) : null}
        >
          <span>View Trip Details</span>
          <ChevronRight className="w-4 h-4" />
        </Button>
      </CardContent>
    </Card>
  );
}
