import { useState, useEffect } from "react";
import useUser from "@/utils/useUser";
import { Check, Truck, Gauge, Fuel, MapPin } from "lucide-react";

function MainComponent() {
  const { data: user, loading: userLoading } = useUser();
  const [companyName, setCompanyName] = useState("");
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    // Load pending company data from localStorage
    if (typeof window !== "undefined") {
      const pendingCompanyName = localStorage.getItem("pendingCompanyName");
      if (pendingCompanyName && !companyName) {
        setCompanyName(pendingCompanyName);
      }
    }
  }, [user, companyName]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      const response = await fetch("/api/onboarding", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ companyName }),
      });

      if (!response.ok) {
        throw new Error("Failed to complete onboarding");
      }

      // Create demo data for new users
      const demoResponse = await fetch("/api/demo-data", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
      });

      if (demoResponse.ok) {
        console.log("Demo data created successfully");
      }

      // Clear localStorage
      localStorage.removeItem("pendingCompanyName");
      setSuccess(true);

      // Redirect to dashboard after short delay
      setTimeout(() => {
        window.location.href = "/";
      }, 2000);
    } catch (error) {
      console.error("Onboarding error:", error);
      setLoading(false);
    }
  };

  if (userLoading) {
    return (
      <div className="flex min-h-screen w-full flex-col bg-[#F3F4F6]">
        {/* Header */}
        <header className="bg-gradient-to-r from-[#1D4ED8] via-[#2563EB] to-[#1E3A8A] px-6 py-4 shadow-[0_4px_20px_rgba(37,99,235,0.3)]">
          <div className="max-w-7xl mx-auto flex items-center">
            <img
              src="https://ucarecdn.com/2a5060b5-8e8f-4c51-8fa3-723daa3f457d/-/format/auto/"
              alt="TrukIQ Logo"
              className="w-12 h-12"
            />
            <span className="ml-3 text-xl font-bold text-white">TrukIQ</span>
          </div>
        </header>

        <div className="flex-1 flex items-center justify-center">
          <div className="text-center">
            <div className="animate-spin h-10 w-10 border-3 border-[#2563EB] border-t-transparent rounded-full mx-auto mb-4"></div>
            <p className="text-slate-600">Loading...</p>
          </div>
        </div>
      </div>
    );
  }

  if (success) {
    return (
      <div className="flex min-h-screen w-full flex-col bg-[#F3F4F6]">
        {/* Header */}
        <header className="bg-gradient-to-r from-[#1D4ED8] via-[#2563EB] to-[#1E3A8A] px-6 py-4 shadow-[0_4px_20px_rgba(37,99,235,0.3)]">
          <div className="max-w-7xl mx-auto flex items-center">
            <img
              src="https://ucarecdn.com/2a5060b5-8e8f-4c51-8fa3-723daa3f457d/-/format/auto/"
              alt="TrukIQ Logo"
              className="w-12 h-12"
            />
            <span className="ml-3 text-xl font-bold text-white">TrukIQ</span>
          </div>
        </header>

        <div className="flex-1 flex items-center justify-center p-4">
          <div className="text-center bg-white rounded-2xl p-10 shadow-[0_10px_30px_rgba(15,23,42,0.12)] border border-slate-100">
            <div className="mx-auto mb-6 flex h-20 w-20 items-center justify-center rounded-full bg-green-100">
              <Check className="h-10 w-10 text-green-600" strokeWidth={2.5} />
            </div>
            <h1 className="text-2xl font-bold text-slate-900 mb-2">Welcome to TrukIQ!</h1>
            <p className="text-slate-500">
              Your account is ready. Redirecting to your dashboard...
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen w-full flex-col bg-[#F3F4F6]">
      {/* Header */}
      <header className="bg-gradient-to-r from-[#1D4ED8] via-[#2563EB] to-[#1E3A8A] px-6 py-4 shadow-[0_4px_20px_rgba(37,99,235,0.3)]">
        <div className="max-w-7xl mx-auto flex items-center">
          <img
            src="https://ucarecdn.com/2a5060b5-8e8f-4c51-8fa3-723daa3f457d/-/format/auto/"
            alt="TrukIQ Logo"
            className="w-12 h-12"
          />
          <span className="ml-3 text-xl font-bold text-white">TrukIQ</span>
        </div>
      </header>

      {/* Main content */}
      <div className="flex-1 flex items-center justify-center p-4">
        <form
          onSubmit={handleSubmit}
          className="w-full max-w-md rounded-2xl bg-white p-8 shadow-[0_10px_30px_rgba(15,23,42,0.12)] border border-slate-100"
        >
          <div className="mb-8 text-center">
            <div className="mx-auto mb-4">
              <img
                src="https://ucarecdn.com/2a5060b5-8e8f-4c51-8fa3-723daa3f457d/-/format/auto/"
                alt="TrukIQ Logo"
                className="w-20 h-20 mx-auto"
              />
            </div>
            <h1 className="text-2xl font-bold text-slate-900">Complete Setup</h1>
            <p className="mt-2 text-sm text-slate-500">
              Let's finish setting up your TrukIQ account
            </p>
          </div>

          <div className="space-y-6">
            <div className="space-y-2">
              <label className="block text-sm font-medium text-slate-700">
                Company Name
              </label>
              <div className="overflow-hidden rounded-xl border border-slate-200 bg-white px-4 py-3 focus-within:border-[#2563EB] focus-within:ring-2 focus-within:ring-[#2563EB]/20 transition-all">
                <input
                  required
                  type="text"
                  value={companyName}
                  onChange={(e) => setCompanyName(e.target.value)}
                  placeholder="Enter your company name"
                  className="w-full bg-transparent text-base outline-none text-slate-900 placeholder:text-slate-400"
                />
              </div>
            </div>

            <div className="bg-[#2563EB]/5 border border-[#2563EB]/20 rounded-xl p-5">
              <h3 className="font-semibold text-slate-900 mb-3">What's next?</h3>
              <ul className="space-y-3">
                <li className="flex items-center gap-3 text-sm text-slate-600">
                  <div className="w-8 h-8 rounded-lg bg-[#2563EB]/10 flex items-center justify-center">
                    <Truck className="w-4 h-4 text-[#2563EB]" strokeWidth={1.8} />
                  </div>
                  Add your first truck to the fleet
                </li>
                <li className="flex items-center gap-3 text-sm text-slate-600">
                  <div className="w-8 h-8 rounded-lg bg-[#2563EB]/10 flex items-center justify-center">
                    <Gauge className="w-4 h-4 text-[#2563EB]" strokeWidth={1.8} />
                  </div>
                  Connect telematics devices
                </li>
                <li className="flex items-center gap-3 text-sm text-slate-600">
                  <div className="w-8 h-8 rounded-lg bg-[#2563EB]/10 flex items-center justify-center">
                    <Fuel className="w-4 h-4 text-[#2563EB]" strokeWidth={1.8} />
                  </div>
                  Start monitoring fuel efficiency
                </li>
                <li className="flex items-center gap-3 text-sm text-slate-600">
                  <div className="w-8 h-8 rounded-lg bg-[#2563EB]/10 flex items-center justify-center">
                    <MapPin className="w-4 h-4 text-[#2563EB]" strokeWidth={1.8} />
                  </div>
                  View real-time truck locations
                </li>
              </ul>
            </div>

            <button
              type="submit"
              disabled={loading || !companyName.trim()}
              className="w-full rounded-xl bg-[#2563EB] px-4 py-3.5 text-base font-medium text-white shadow-[0_10px_20px_rgba(37,99,235,0.35)] transition-all hover:bg-[#1D4ED8] hover:shadow-[0_12px_24px_rgba(37,99,235,0.4)] focus:outline-none focus:ring-2 focus:ring-[#2563EB] focus:ring-offset-2 disabled:opacity-50"
            >
              {loading ? "Setting up..." : "Complete Setup"}
            </button>
          </div>
        </form>
      </div>

      {/* Footer */}
      <footer className="py-4 text-center text-sm text-slate-500">
        <p>&copy; 2024 TrukIQ. All rights reserved.</p>
      </footer>
    </div>
  );
}

export default MainComponent;
