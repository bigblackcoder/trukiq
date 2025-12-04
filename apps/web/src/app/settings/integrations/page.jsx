"use client";

/**
 * Integrations Settings Page
 * Phase 2: ELD & Fuel Card Connections
 *
 * Allows users to:
 * - Connect/disconnect ELD providers (Samsara, Motive)
 * - Connect/disconnect Fuel Card providers (WEX, Comdata)
 * - Map ELD vehicles to TrukIQ truck profiles
 * - View connection status and sync history
 */

import { useState, useEffect } from "react";
import {
  ArrowLeft,
  Link2,
  Truck,
  CreditCard,
  RefreshCw,
  Check,
  X,
  AlertCircle,
  Loader2,
  ExternalLink,
  ChevronRight,
  Unplug,
} from "lucide-react";
import { toast } from "sonner";
import Footer from "@/components/Footer";

export default function IntegrationsPage() {
  const [eldConnections, setEldConnections] = useState([]);
  const [eldProviders, setEldProviders] = useState([]);
  const [fuelCardConnections, setFuelCardConnections] = useState([]);
  const [fuelCardProviders, setFuelCardProviders] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [activeModal, setActiveModal] = useState(null); // 'eld-vehicles', 'fuel-card-connect'

  // Check for success/error messages from OAuth callback
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const success = params.get("success");
    const error = params.get("error");
    const message = params.get("message");

    if (success) {
      toast.success(message || `Successfully connected to ${success}`);
      // Clear URL params
      window.history.replaceState({}, "", "/settings/integrations");
    } else if (error) {
      toast.error(message || `Connection failed: ${error}`);
      window.history.replaceState({}, "", "/settings/integrations");
    }

    fetchConnections();
  }, []);

  const fetchConnections = async () => {
    setIsLoading(true);
    try {
      const [eldRes, fuelRes] = await Promise.all([
        fetch("/api/integrations/eld"),
        fetch("/api/integrations/fuel-cards"),
      ]);

      const eldData = await eldRes.json();
      const fuelData = await fuelRes.json();

      if (eldData.success) {
        setEldConnections(eldData.connections || []);
        setEldProviders(eldData.availableProviders || []);
      }

      if (fuelData.success) {
        setFuelCardConnections(fuelData.connections || []);
        setFuelCardProviders(fuelData.availableProviders || []);
      }
    } catch (error) {
      console.error("Failed to fetch integrations:", error);
      toast.error("Failed to load integrations");
    } finally {
      setIsLoading(false);
    }
  };

  const connectELD = async (providerId) => {
    try {
      const response = await fetch(
        `/api/integrations/eld/${providerId}/connect`
      );
      const data = await response.json();

      if (data.success && data.authUrl) {
        // Redirect to provider OAuth
        window.location.href = data.authUrl;
      } else {
        toast.error(data.error || "Failed to start connection");
      }
    } catch (error) {
      toast.error("Failed to connect ELD");
    }
  };

  const disconnectELD = async (connectionId, provider) => {
    if (
      !confirm(
        `Are you sure you want to disconnect ${provider}? Historical data will be preserved.`
      )
    ) {
      return;
    }

    try {
      const response = await fetch(
        `/api/integrations/eld?connectionId=${connectionId}`,
        { method: "DELETE" }
      );
      const data = await response.json();

      if (data.success) {
        toast.success(`Disconnected from ${provider}`);
        fetchConnections();
      } else {
        toast.error(data.error || "Failed to disconnect");
      }
    } catch (error) {
      toast.error("Failed to disconnect ELD");
    }
  };

  const disconnectFuelCard = async (connectionId, provider) => {
    if (
      !confirm(
        `Are you sure you want to disconnect ${provider}? Historical data will be preserved.`
      )
    ) {
      return;
    }

    try {
      const response = await fetch(
        `/api/integrations/fuel-cards?connectionId=${connectionId}`,
        { method: "DELETE" }
      );
      const data = await response.json();

      if (data.success) {
        toast.success(`Disconnected from ${provider}`);
        fetchConnections();
      } else {
        toast.error(data.error || "Failed to disconnect");
      }
    } catch (error) {
      toast.error("Failed to disconnect fuel card");
    }
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] font-inter">
      {/* Header */}
      <header className="bg-white shadow-sm border-b px-4 md:px-6 py-4 sticky top-0 z-10">
        <div className="flex items-center">
          <a href="/settings" className="mr-4">
            <ArrowLeft className="w-6 h-6 text-slate-500 hover:text-slate-700" />
          </a>
          <div className="flex items-center">
            <img
              src="https://ucarecdn.com/2a5060b5-8e8f-4c51-8fa3-723daa3f457d/-/format/auto/"
              alt="TrukIQ Logo"
              className="w-8 h-8 mr-2"
            />
            <h1 className="text-xl font-semibold text-slate-800 flex items-center gap-2">
              Integrations
              <Link2 className="w-5 h-5 text-slate-400" />
            </h1>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 md:px-6 py-6">
        <div className="max-w-4xl mx-auto space-y-8">
          {/* Info Banner */}
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
            <div className="flex gap-3">
              <div className="flex-shrink-0">
                <Link2 className="w-5 h-5 text-blue-600" />
              </div>
              <div>
                <h3 className="text-sm font-medium text-blue-800">
                  Zero-Entry Trip Tracking
                </h3>
                <p className="text-sm text-blue-700 mt-1">
                  Connect your ELD and fuel cards to automatically track trips,
                  fuel purchases, and improve prediction accuracy - no manual
                  entry required.
                </p>
              </div>
            </div>
          </div>

          {isLoading ? (
            <div className="bg-white rounded-lg p-8 shadow-sm border">
              <div className="flex items-center justify-center">
                <Loader2 className="w-8 h-8 animate-spin text-blue-500" />
              </div>
            </div>
          ) : (
            <>
              {/* ELD Integrations */}
              <section>
                <div className="flex items-center gap-2 mb-4">
                  <Truck className="w-5 h-5 text-slate-600" />
                  <h2 className="text-lg font-semibold text-slate-800">
                    ELD Devices
                  </h2>
                </div>
                <p className="text-sm text-slate-500 mb-4">
                  Connect your Electronic Logging Device for automatic trip
                  tracking and telemetry data.
                </p>

                <div className="grid gap-4">
                  {eldProviders.map((provider) => {
                    const connection = eldConnections.find(
                      (c) => c.provider === provider.id && c.status === "active"
                    );

                    return (
                      <div
                        key={provider.id}
                        className="bg-white rounded-lg border shadow-sm overflow-hidden"
                      >
                        <div className="p-4">
                          <div className="flex items-start justify-between">
                            <div className="flex items-center gap-4">
                              <div className="w-12 h-12 bg-slate-100 rounded-lg flex items-center justify-center">
                                <Truck className="w-6 h-6 text-slate-600" />
                              </div>
                              <div>
                                <h3 className="font-medium text-slate-800">
                                  {provider.name}
                                </h3>
                                <p className="text-sm text-slate-500">
                                  {provider.description}
                                </p>
                              </div>
                            </div>

                            {connection ? (
                              <div className="flex items-center gap-2">
                                <span className="flex items-center gap-1 text-sm text-green-600 bg-green-50 px-2 py-1 rounded-full">
                                  <Check className="w-4 h-4" />
                                  Connected
                                </span>
                              </div>
                            ) : (
                              <button
                                onClick={() => connectELD(provider.id)}
                                className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white text-sm font-medium rounded-lg hover:bg-blue-700"
                              >
                                Connect
                                <ExternalLink className="w-4 h-4" />
                              </button>
                            )}
                          </div>

                          {connection && (
                            <div className="mt-4 pt-4 border-t border-slate-100">
                              <div className="flex items-center justify-between">
                                <div className="flex items-center gap-6 text-sm text-slate-600">
                                  <span>
                                    <strong>
                                      {connection.organizationName}
                                    </strong>
                                  </span>
                                  <span>
                                    {connection.vehicleCount} vehicles (
                                    {connection.mappedVehicleCount} mapped)
                                  </span>
                                  {connection.lastSyncAt && (
                                    <span className="text-slate-400">
                                      Last sync:{" "}
                                      {new Date(
                                        connection.lastSyncAt
                                      ).toLocaleString()}
                                    </span>
                                  )}
                                </div>
                                <div className="flex items-center gap-2">
                                  <a
                                    href={`/settings/integrations/eld/${connection.id}/vehicles`}
                                    className="text-sm text-blue-600 hover:underline flex items-center gap-1"
                                  >
                                    Manage Vehicles
                                    <ChevronRight className="w-4 h-4" />
                                  </a>
                                  <button
                                    onClick={() =>
                                      disconnectELD(
                                        connection.id,
                                        provider.name
                                      )
                                    }
                                    className="p-2 text-slate-400 hover:text-red-500"
                                    title="Disconnect"
                                  >
                                    <Unplug className="w-4 h-4" />
                                  </button>
                                </div>
                              </div>
                              {connection.syncError && (
                                <div className="mt-2 flex items-center gap-2 text-sm text-amber-600 bg-amber-50 px-3 py-2 rounded">
                                  <AlertCircle className="w-4 h-4" />
                                  {connection.syncError}
                                </div>
                              )}
                            </div>
                          )}
                        </div>

                        {!connection && (
                          <div className="px-4 py-3 bg-slate-50 border-t">
                            <div className="flex flex-wrap gap-2">
                              {provider.features.map((feature) => (
                                <span
                                  key={feature}
                                  className="text-xs text-slate-600 bg-white px-2 py-1 rounded border"
                                >
                                  {feature}
                                </span>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </section>

              {/* Fuel Card Integrations */}
              <section>
                <div className="flex items-center gap-2 mb-4">
                  <CreditCard className="w-5 h-5 text-slate-600" />
                  <h2 className="text-lg font-semibold text-slate-800">
                    Fuel Cards
                  </h2>
                </div>
                <p className="text-sm text-slate-500 mb-4">
                  Connect your fuel card to automatically import transactions
                  and track actual fuel costs.
                </p>

                <div className="grid gap-4">
                  {fuelCardProviders.map((provider) => {
                    const connection = fuelCardConnections.find(
                      (c) => c.provider === provider.id && c.status === "active"
                    );

                    return (
                      <div
                        key={provider.id}
                        className="bg-white rounded-lg border shadow-sm overflow-hidden"
                      >
                        <div className="p-4">
                          <div className="flex items-start justify-between">
                            <div className="flex items-center gap-4">
                              <div className="w-12 h-12 bg-slate-100 rounded-lg flex items-center justify-center">
                                <CreditCard className="w-6 h-6 text-slate-600" />
                              </div>
                              <div>
                                <h3 className="font-medium text-slate-800">
                                  {provider.name}
                                </h3>
                                <p className="text-sm text-slate-500">
                                  {provider.description}
                                </p>
                              </div>
                            </div>

                            {connection ? (
                              <div className="flex items-center gap-2">
                                <span className="flex items-center gap-1 text-sm text-green-600 bg-green-50 px-2 py-1 rounded-full">
                                  <Check className="w-4 h-4" />
                                  Connected
                                </span>
                              </div>
                            ) : (
                              <button
                                onClick={() =>
                                  setActiveModal({
                                    type: "fuel-card-connect",
                                    provider,
                                  })
                                }
                                className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white text-sm font-medium rounded-lg hover:bg-blue-700"
                              >
                                Connect
                              </button>
                            )}
                          </div>

                          {connection && (
                            <div className="mt-4 pt-4 border-t border-slate-100">
                              <div className="flex items-center justify-between">
                                <div className="flex items-center gap-6 text-sm text-slate-600">
                                  <span>
                                    <strong>{connection.accountName}</strong>
                                  </span>
                                  <span>
                                    {connection.transactionCount} transactions
                                  </span>
                                  <span>
                                    $
                                    {connection.totalSpend?.toLocaleString(
                                      undefined,
                                      { minimumFractionDigits: 2 }
                                    )}{" "}
                                    total
                                  </span>
                                  {connection.lastSyncAt && (
                                    <span className="text-slate-400">
                                      Last sync:{" "}
                                      {new Date(
                                        connection.lastSyncAt
                                      ).toLocaleString()}
                                    </span>
                                  )}
                                </div>
                                <div className="flex items-center gap-2">
                                  <a
                                    href="/fuel/transactions"
                                    className="text-sm text-blue-600 hover:underline flex items-center gap-1"
                                  >
                                    View Transactions
                                    <ChevronRight className="w-4 h-4" />
                                  </a>
                                  <button
                                    onClick={() =>
                                      disconnectFuelCard(
                                        connection.id,
                                        provider.name
                                      )
                                    }
                                    className="p-2 text-slate-400 hover:text-red-500"
                                    title="Disconnect"
                                  >
                                    <Unplug className="w-4 h-4" />
                                  </button>
                                </div>
                              </div>
                              {connection.syncError && (
                                <div className="mt-2 flex items-center gap-2 text-sm text-amber-600 bg-amber-50 px-3 py-2 rounded">
                                  <AlertCircle className="w-4 h-4" />
                                  {connection.syncError}
                                </div>
                              )}
                            </div>
                          )}
                        </div>

                        {!connection && (
                          <div className="px-4 py-3 bg-slate-50 border-t">
                            <div className="flex flex-wrap gap-2">
                              {provider.features.map((feature) => (
                                <span
                                  key={feature}
                                  className="text-xs text-slate-600 bg-white px-2 py-1 rounded border"
                                >
                                  {feature}
                                </span>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </section>
            </>
          )}

          {/* Refresh Button */}
          <div className="flex justify-center">
            <button
              onClick={fetchConnections}
              disabled={isLoading}
              className="flex items-center gap-2 text-sm text-slate-600 hover:text-slate-800"
            >
              <RefreshCw
                className={`w-4 h-4 ${isLoading ? "animate-spin" : ""}`}
              />
              Refresh Connections
            </button>
          </div>
        </div>
      </main>

      {/* Fuel Card Connect Modal */}
      {activeModal?.type === "fuel-card-connect" && (
        <FuelCardConnectModal
          provider={activeModal.provider}
          onClose={() => setActiveModal(null)}
          onSuccess={() => {
            setActiveModal(null);
            fetchConnections();
          }}
        />
      )}

      <Footer />
    </div>
  );
}

/**
 * Fuel Card Connection Modal
 */
function FuelCardConnectModal({ provider, onClose, onSuccess }) {
  const [formData, setFormData] = useState({
    accountId: "",
    apiKey: "",
    accountName: "",
  });
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);

    try {
      const response = await fetch("/api/integrations/fuel-cards", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          provider: provider.id,
          ...formData,
        }),
      });

      const data = await response.json();

      if (data.success) {
        toast.success(`Connected to ${provider.name}`);
        onSuccess();
      } else {
        toast.error(data.error || "Failed to connect");
      }
    } catch (error) {
      toast.error("Failed to connect fuel card");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg shadow-xl max-w-md w-full">
        <div className="px-6 py-4 border-b flex items-center justify-between">
          <div className="flex items-center gap-3">
            <CreditCard className="w-5 h-5 text-slate-600" />
            <h2 className="text-lg font-semibold">Connect {provider.name}</h2>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Account Name (optional)
            </label>
            <input
              type="text"
              value={formData.accountName}
              onChange={(e) =>
                setFormData({ ...formData, accountName: e.target.value })
              }
              placeholder="e.g., My Fleet Card"
              className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Account ID / Card Number
            </label>
            <input
              type="text"
              value={formData.accountId}
              onChange={(e) =>
                setFormData({ ...formData, accountId: e.target.value })
              }
              placeholder="Enter your account ID"
              required
              className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              API Key / PIN
            </label>
            <input
              type="password"
              value={formData.apiKey}
              onChange={(e) =>
                setFormData({ ...formData, apiKey: e.target.value })
              }
              placeholder="Enter your API key or PIN"
              required
              className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            <p className="text-xs text-slate-400 mt-1">
              Your credentials are encrypted and stored securely
            </p>
          </div>

          <div className="pt-4 flex gap-3">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 px-4 py-2 border border-slate-200 text-slate-700 rounded-lg hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 flex items-center justify-center gap-2"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Connecting...
                </>
              ) : (
                "Connect"
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
