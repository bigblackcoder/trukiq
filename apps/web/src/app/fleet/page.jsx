"use client";

import { useState, useEffect } from "react";
import {
  Truck,
  Plus,
  Edit,
  CheckCircle,
  XCircle,
  Calendar,
  Settings,
  Activity,
  Search,
  MapPin,
  Fuel,
  Gauge,
  AlertCircle,
} from "lucide-react";
import { AppShell } from "@/components/layout";
import { useUserRole } from "@/hooks/useUserRole";
import { canManageTrucks } from "@/utils/permissions";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { CardSpotlight } from "@/components/aceternity/card-spotlight";
import { MovingBorder } from "@/components/aceternity/moving-border";
import { cn } from "@/lib/utils";
import { isDemoDataEnabled } from "@/utils/demoMode";

// Demo trucks for showcase when no real data exists (same as useTruckData.js)
const DEMO_TRUCKS = [
  {
    id: 1,
    nickname: "Big Blue",
    make: "Freightliner",
    model: "Cascadia",
    year: 2022,
    type: "sleeper",
    telematics_provider: "samsara",
    telematics_device_id: "SM-001234",
    is_active: true,
  },
  {
    id: 2,
    nickname: "Road Runner",
    make: "Peterbilt",
    model: "579",
    year: 2021,
    type: "day_cab",
    telematics_provider: "keeptruckin",
    telematics_device_id: "KT-005678",
    is_active: false,
  },
];

export default function FleetManagement() {
  const { role, isLoading: roleLoading } = useUserRole();
  const [trucks, setTrucks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showAddForm, setShowAddForm] = useState(false);
  const [editingTruck, setEditingTruck] = useState(null);
  const [selectedTruck, setSelectedTruck] = useState(null);
  const [searchQuery, setSearchQuery] = useState("");

  // Check if user can manage trucks
  const canManage = canManageTrucks(role || "owner_operator");

  useEffect(() => {
    fetchTrucks();
  }, []);

  const fetchTrucks = async () => {
    try {
      const response = await fetch("/api/trucks");
      if (!response.ok) {
        throw new Error(`Error fetching trucks: ${response.status}`);
      }
      const trucksData = await response.json();
      // Only use demo trucks if demo mode is enabled
      const finalTrucks =
        trucksData.length > 0 ? trucksData : isDemoDataEnabled() ? DEMO_TRUCKS : [];
      setTrucks(finalTrucks);
      setLoading(false);
    } catch (error) {
      console.error("Failed to fetch trucks:", error);
      // Only fall back to demo trucks on error if demo mode is enabled
      setTrucks(isDemoDataEnabled() ? DEMO_TRUCKS : []);
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto"></div>
          <p className="mt-4 text-muted-foreground">Loading fleet...</p>
        </div>
      </div>
    );
  }

  // Filter trucks based on search
  const filteredTrucks = trucks.filter(
    (truck) =>
      truck.nickname?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      truck.make?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      truck.model?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const activeTrucks = trucks.filter((t) => t.is_active).length;
  const inactiveTrucks = trucks.filter((t) => !t.is_active).length;

  // Show access denied if user can't manage trucks
  if (!roleLoading && !canManage) {
    return (
      <AppShell title="Fleet Management">
        <div className="flex items-center justify-center min-h-[60vh]">
          <Card className="max-w-md">
            <CardContent className="p-8 text-center">
              <AlertCircle className="w-16 h-16 text-muted-foreground mx-auto mb-4" />
              <h2 className="text-2xl font-bold mb-2">Access Restricted</h2>
              <p className="text-muted-foreground mb-4">
                Fleet management is only available for Owner Operators and Fleet Owners.
              </p>
              <p className="text-sm text-muted-foreground">
                Update your role in <a href="/account/profile" className="text-primary hover:underline">Profile Settings</a> to access this feature.
              </p>
            </CardContent>
          </Card>
        </div>
      </AppShell>
    );
  }

  return (
    <AppShell
      title="Fleet Management"
      headerActions={
        canManage && (
          <Button onClick={() => setShowAddForm(true)} size="sm">
            <Plus className="w-4 h-4 mr-2" />
            Add Truck
          </Button>
        )
      }
    >
      {/* Error Message */}
      {error && (
        <div className="mx-4 mt-4 p-4 bg-destructive/10 border border-destructive/20 rounded-lg">
          <p className="text-sm text-destructive">{error}</p>
        </div>
      )}

      {/* Desktop: Split-screen layout */}
      <div className="lg:flex lg:h-[calc(100vh-4rem)]">
        {/* Left Panel - Truck List (40% on desktop) */}
        <div className="lg:w-[40%] lg:border-r border-border flex flex-col">
          {/* Search and Stats */}
          <div className="p-4 border-b border-border bg-card sticky top-0 z-[1]">
            {/* Search bar */}
            <div className="relative mb-4">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                type="text"
                placeholder="Search trucks..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10"
              />
            </div>

            {/* Stats row */}
            <div className="flex gap-3">
              <Card className="flex-1 p-3">
                <p className="text-xs text-primary font-medium">Total</p>
                <p className="text-lg font-semibold">{trucks.length}</p>
              </Card>
              <Card className="flex-1 p-3 bg-green-50 dark:bg-green-950/30 border-green-200 dark:border-green-900">
                <p className="text-xs text-green-600 font-medium">Active</p>
                <p className="text-lg font-semibold text-green-700">{activeTrucks}</p>
              </Card>
              <Card className="flex-1 p-3">
                <p className="text-xs text-muted-foreground font-medium">Inactive</p>
                <p className="text-lg font-semibold">{inactiveTrucks}</p>
              </Card>
            </div>
          </div>

          {/* Truck Cards List with ScrollArea */}
          <ScrollArea className="flex-1">
            <div className="p-4 space-y-3">
              {filteredTrucks.length === 0 ? (
                <div className="text-center py-8">
                  <Truck className="w-12 h-12 text-muted-foreground/30 mx-auto mb-3" />
                  <p className="text-muted-foreground">
                    {searchQuery ? "No trucks found" : "No trucks in fleet"}
                  </p>
                  {!searchQuery && (
                    <Button
                      variant="link"
                      onClick={() => setShowAddForm(true)}
                      className="mt-3"
                    >
                      Add your first truck
                    </Button>
                  )}
                </div>
              ) : (
                filteredTrucks.map((truck) => (
                  <TruckCard
                    key={truck.id}
                    truck={truck}
                    isSelected={selectedTruck?.id === truck.id}
                    onSelect={() => setSelectedTruck(truck)}
                    onEdit={() => setEditingTruck(truck)}
                  />
                ))
              )}
            </div>
          </ScrollArea>
        </div>

        {/* Right Panel - Truck Detail (60% on desktop) */}
        <div className="hidden lg:flex lg:w-[60%] bg-muted/30">
          {selectedTruck ? (
            <TruckDetailPanel
              truck={selectedTruck}
              onEdit={() => setEditingTruck(selectedTruck)}
            />
          ) : (
            <div className="flex items-center justify-center w-full h-full">
              <div className="text-center">
                <Truck className="w-16 h-16 text-muted-foreground/20 mx-auto mb-4" />
                <p className="text-muted-foreground text-lg">Select a truck to view details</p>
                <p className="text-muted-foreground/60 text-sm mt-1">
                  Click on any truck from the list
                </p>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Mobile: Stats + List View */}
      <div className="lg:hidden">
        {/* Mobile Stats */}
        <div className="p-4 grid grid-cols-3 gap-3">
          <Card className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-muted-foreground">Total</p>
                <p className="text-xl font-semibold">{trucks.length}</p>
              </div>
              <Truck className="w-5 h-5 text-primary" />
            </div>
          </Card>
          <Card className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-muted-foreground">Active</p>
                <p className="text-xl font-semibold text-green-600">{activeTrucks}</p>
              </div>
              <Activity className="w-5 h-5 text-green-500" />
            </div>
          </Card>
          <Card className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-muted-foreground">Avg Age</p>
                <p className="text-xl font-semibold">
                  {trucks.length > 0
                    ? `${Math.round(trucks.reduce((sum, t) => sum + (2024 - t.year), 0) / trucks.length)}y`
                    : "0y"}
                </p>
              </div>
              <Calendar className="w-5 h-5 text-purple-500" />
            </div>
          </Card>
        </div>

        {/* Mobile Truck List */}
        <div className="p-4 space-y-3">
          {trucks.map((truck) => (
            <TruckCard
              key={truck.id}
              truck={truck}
              isSelected={false}
              onSelect={() => {}}
              onEdit={() => setEditingTruck(truck)}
            />
          ))}
        </div>
      </div>

      {/* Add/Edit Truck Dialog */}
      <TruckFormDialog
        open={showAddForm || !!editingTruck}
        truck={editingTruck}
        onClose={() => {
          setShowAddForm(false);
          setEditingTruck(null);
        }}
        onSave={() => {
          fetchTrucks();
          setShowAddForm(false);
          setEditingTruck(null);
        }}
      />
    </AppShell>
  );
}

// Truck Card Component with Spotlight effect
function TruckCard({ truck, isSelected, onSelect, onEdit }) {
  const getTypeVariant = (type) => {
    switch (type) {
      case "sleeper": return "default";
      case "day_cab": return "secondary";
      case "flatbed": return "outline";
      case "reefer": return "default";
      default: return "secondary";
    }
  };

  return (
    <CardSpotlight
      className={cn(
        "cursor-pointer transition-all",
        isSelected && "ring-2 ring-primary"
      )}
      spotlightColor={isSelected ? "rgba(59, 130, 246, 0.25)" : "rgba(59, 130, 246, 0.1)"}
    >
      <div onClick={onSelect} className="p-4">
        <div className="flex items-start justify-between mb-3">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-primary/10">
              <Truck className="w-5 h-5 text-primary" />
            </div>
            <div>
              <h3 className="font-semibold">{truck.nickname}</h3>
              <p className="text-sm text-muted-foreground">
                {truck.make} {truck.model} ({truck.year})
              </p>
            </div>
          </div>
          <Badge variant={truck.is_active ? "default" : "secondary"}>
            <span className={cn(
              "w-1.5 h-1.5 rounded-full mr-1.5",
              truck.is_active ? "bg-green-500" : "bg-gray-400"
            )} />
            {truck.is_active ? "Active" : "Inactive"}
          </Badge>
        </div>

        <div className="flex items-center gap-2 text-xs">
          <Badge variant={getTypeVariant(truck.type)}>
            {truck.type?.replace("_", " ") || "Unknown"}
          </Badge>
          <span className="text-muted-foreground">|</span>
          <span className="text-muted-foreground">{truck.telematics_provider}</span>
        </div>
      </div>
    </CardSpotlight>
  );
}

// Truck Detail Panel with shadcn Tabs
function TruckDetailPanel({ truck, onEdit }) {
  return (
    <div className="h-full flex flex-col w-full">
      {/* Map placeholder with truck info overlay */}
      <div className="h-48 bg-muted relative">
        <div className="absolute inset-0 flex items-center justify-center">
          <MapPin className="w-8 h-8 text-muted-foreground/40" />
          <span className="ml-2 text-muted-foreground">Map View</span>
        </div>
        {/* Truck info overlay with Moving Border effect */}
        <div className="absolute bottom-4 left-4 right-4">
          <MovingBorder duration={3000} containerClassName="w-full">
            <div className="p-3 bg-card">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="p-2 rounded-lg bg-primary">
                    <Truck className="w-5 h-5 text-primary-foreground" />
                  </div>
                  <div>
                    <h2 className="font-semibold">{truck.nickname}</h2>
                    <p className="text-sm text-muted-foreground">
                      {truck.make} {truck.model}
                    </p>
                  </div>
                </div>
                <Button variant="ghost" size="icon" onClick={onEdit}>
                  <Edit className="w-5 h-5" />
                </Button>
              </div>
            </div>
          </MovingBorder>
        </div>
      </div>

      {/* Tabs */}
      <Tabs defaultValue="details" className="flex-1 flex flex-col">
        <TabsList className="w-full justify-start rounded-none border-b bg-card px-4">
          <TabsTrigger value="details">Details</TabsTrigger>
          <TabsTrigger value="telemetry">Live Data</TabsTrigger>
          <TabsTrigger value="history">History</TabsTrigger>
          <TabsTrigger value="maintenance">Maintenance</TabsTrigger>
        </TabsList>

        <ScrollArea className="flex-1">
          <TabsContent value="details" className="p-4 space-y-4 mt-0">
            {/* Status Card */}
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-sm">Status</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex items-center gap-2">
                  {truck.is_active ? (
                    <>
                      <CheckCircle className="w-5 h-5 text-green-500" />
                      <span className="text-green-700 font-medium">Active & Online</span>
                    </>
                  ) : (
                    <>
                      <XCircle className="w-5 h-5 text-muted-foreground" />
                      <span className="text-muted-foreground font-medium">Inactive</span>
                    </>
                  )}
                </div>
              </CardContent>
            </Card>

            {/* Specifications Card */}
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-sm">Specifications</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Make</span>
                  <span className="font-medium">{truck.make}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Model</span>
                  <span className="font-medium">{truck.model}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Year</span>
                  <span className="font-medium">{truck.year}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Type</span>
                  <span className="font-medium capitalize">{truck.type?.replace("_", " ")}</span>
                </div>
              </CardContent>
            </Card>

            {/* Telematics Card */}
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-sm">Telematics</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Provider</span>
                  <span className="font-medium capitalize">{truck.telematics_provider}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Device ID</span>
                  <span className="font-medium font-mono text-sm">
                    {truck.telematics_device_id || "Not set"}
                  </span>
                </div>
              </CardContent>
            </Card>

            {/* Quick Actions */}
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-sm">Quick Actions</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-2 gap-3">
                  <Button variant="secondary" asChild>
                    <a href={`/?truck=${truck.id}`}>
                      <Activity className="w-4 h-4 mr-2" />
                      View Dashboard
                    </a>
                  </Button>
                  <Button variant="outline" onClick={onEdit}>
                    <Edit className="w-4 h-4 mr-2" />
                    Edit Truck
                  </Button>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="telemetry" className="p-4 space-y-4 mt-0">
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-sm">Live Telemetry Data</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-2 gap-4">
                  <div className="p-3 bg-muted rounded-lg">
                    <div className="flex items-center gap-2 mb-1">
                      <Gauge className="w-4 h-4 text-primary" />
                      <span className="text-xs text-muted-foreground">Speed</span>
                    </div>
                    <p className="text-xl font-semibold">-- mph</p>
                  </div>
                  <div className="p-3 bg-muted rounded-lg">
                    <div className="flex items-center gap-2 mb-1">
                      <Fuel className="w-4 h-4 text-green-500" />
                      <span className="text-xs text-muted-foreground">Fuel</span>
                    </div>
                    <p className="text-xl font-semibold">-- %</p>
                  </div>
                </div>
                <p className="text-sm text-muted-foreground mt-4 text-center">
                  Connect to dashboard to view live data
                </p>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="history" className="p-4 mt-0">
            <Card className="text-center py-8">
              <Calendar className="w-10 h-10 text-muted-foreground/30 mx-auto mb-3" />
              <p className="text-muted-foreground">Trip history coming soon</p>
            </Card>
          </TabsContent>

          <TabsContent value="maintenance" className="p-4 mt-0">
            <Card className="text-center py-8">
              <Settings className="w-10 h-10 text-muted-foreground/30 mx-auto mb-3" />
              <p className="text-muted-foreground">Maintenance records coming soon</p>
            </Card>
          </TabsContent>
        </ScrollArea>
      </Tabs>
    </div>
  );
}

// Truck Form Dialog using shadcn Dialog
function TruckFormDialog({ open, truck, onClose, onSave }) {
  const [formData, setFormData] = useState({
    nickname: "",
    make: "",
    model: "",
    year: new Date().getFullYear(),
    type: "sleeper",
    telematics_provider: "simulator",
    telematics_device_id: "",
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // Update form when truck changes
  useEffect(() => {
    if (truck) {
      setFormData({
        nickname: truck.nickname || "",
        make: truck.make || "",
        model: truck.model || "",
        year: truck.year || new Date().getFullYear(),
        type: truck.type || "sleeper",
        telematics_provider: truck.telematics_provider || "simulator",
        telematics_device_id: truck.telematics_device_id || "",
      });
    } else {
      setFormData({
        nickname: "",
        make: "",
        model: "",
        year: new Date().getFullYear(),
        type: "sleeper",
        telematics_provider: "simulator",
        telematics_device_id: "",
      });
    }
  }, [truck]);

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!formData.nickname || !formData.make || !formData.model) {
      setError("Please fill in all required fields");
      return;
    }

    setLoading(true);
    setError("");

    try {
      const response = await fetch("/api/trucks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      });

      if (!response.ok) {
        throw new Error(`Failed to save truck: ${response.status}`);
      }

      onSave();
    } catch (error) {
      console.error("Failed to save truck:", error);
      setError("Failed to save truck information");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>{truck ? "Edit Truck" : "Add New Truck"}</DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Nickname */}
          <div>
            <label className="block text-sm font-medium mb-1">Nickname *</label>
            <Input
              value={formData.nickname}
              onChange={(e) => setFormData({ ...formData, nickname: e.target.value })}
              placeholder="e.g., Big Blue, Road Runner"
              required
            />
          </div>

          {/* Make and Model */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium mb-1">Make *</label>
              <Select
                value={formData.make}
                onValueChange={(value) => setFormData({ ...formData, make: value })}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select Make" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Peterbilt">Peterbilt</SelectItem>
                  <SelectItem value="Kenworth">Kenworth</SelectItem>
                  <SelectItem value="Freightliner">Freightliner</SelectItem>
                  <SelectItem value="Volvo">Volvo</SelectItem>
                  <SelectItem value="Mack">Mack</SelectItem>
                  <SelectItem value="International">International</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <label className="block text-sm font-medium mb-1">Model *</label>
              <Input
                value={formData.model}
                onChange={(e) => setFormData({ ...formData, model: e.target.value })}
                placeholder="e.g., 579, T680"
                required
              />
            </div>
          </div>

          {/* Year */}
          <div>
            <label className="block text-sm font-medium mb-1">Year</label>
            <Input
              type="number"
              value={formData.year}
              onChange={(e) => setFormData({ ...formData, year: parseInt(e.target.value) })}
              min="1990"
              max={new Date().getFullYear() + 1}
            />
          </div>

          {/* Type */}
          <div>
            <label className="block text-sm font-medium mb-1">Truck Type</label>
            <Select
              value={formData.type}
              onValueChange={(value) => setFormData({ ...formData, type: value })}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="sleeper">Sleeper Cab</SelectItem>
                <SelectItem value="day_cab">Day Cab</SelectItem>
                <SelectItem value="flatbed">Flatbed</SelectItem>
                <SelectItem value="reefer">Reefer</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Telematics Provider */}
          <div>
            <label className="block text-sm font-medium mb-1">Telematics Provider</label>
            <Select
              value={formData.telematics_provider}
              onValueChange={(value) => setFormData({ ...formData, telematics_provider: value })}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="simulator">Simulator (Demo)</SelectItem>
                <SelectItem value="samsara">Samsara</SelectItem>
                <SelectItem value="keeptruckin">KeepTruckin</SelectItem>
                <SelectItem value="geotab">Geotab</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Device ID */}
          <div>
            <label className="block text-sm font-medium mb-1">Device ID</label>
            <Input
              value={formData.telematics_device_id}
              onChange={(e) => setFormData({ ...formData, telematics_device_id: e.target.value })}
              placeholder="Enter device ID"
            />
          </div>

          {/* Error Message */}
          {error && (
            <div className="p-3 bg-destructive/10 border border-destructive/20 rounded-md">
              <p className="text-sm text-destructive">{error}</p>
            </div>
          )}

          {/* Action Buttons */}
          <div className="flex gap-3 pt-4">
            <Button type="submit" disabled={loading} className="flex-1">
              {loading ? "Saving..." : "Save Truck"}
            </Button>
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
