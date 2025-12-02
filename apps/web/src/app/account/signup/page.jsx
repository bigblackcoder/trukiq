import { useState } from "react";
import useAuth from "@/utils/useAuth";

function MainComponent() {
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [companyName, setCompanyName] = useState("");
  const [emailError, setEmailError] = useState("");
  const [checkingEmail, setCheckingEmail] = useState(false);

  const { signUpWithCredentials } = useAuth();

  const validateEmail = async (emailValue) => {
    if (!emailValue || !emailValue.includes("@")) {
      setEmailError("");
      return;
    }

    setCheckingEmail(true);
    try {
      const response = await fetch(
        `/integrations/email-check-2/v1/email/verify?email=${encodeURIComponent(emailValue)}`,
      );
      const result = await response.json();

      if (result.status === "undeliverable") {
        setEmailError("This email address appears to be invalid");
      } else if (result.domain?.disposable === "yes") {
        setEmailError("Please use a business email address");
      } else {
        setEmailError("");
      }
    } catch (error) {
      console.error("Email validation error:", error);
      setEmailError("");
    }
    setCheckingEmail(false);
  };

  const onSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    if (!email || !password || !companyName) {
      setError("Please fill in all fields");
      setLoading(false);
      return;
    }

    if (emailError) {
      setError("Please fix the email address");
      setLoading(false);
      return;
    }

    if (password.length < 8) {
      setError("Password must be at least 8 characters");
      setLoading(false);
      return;
    }

    // Store company info for after signup
    localStorage.setItem("pendingCompanyName", companyName);

    try {
      await signUpWithCredentials({
        email,
        password,
        name: companyName,
        callbackUrl: "/onboarding",
        redirect: true,
      });
    } catch (err) {
      // Supabase error handling
      const errorMessage = err.message || err.error_description || "Something went wrong";

      const errorMessages = {
        "User already registered": "This email is already registered. Try signing in instead.",
        "Password should be at least 6 characters": "Password must be at least 6 characters.",
        "Email not confirmed": "Please check your email to confirm your account.",
        "Signup requires a valid password": "Please enter a valid password.",
        "Invalid email": "Please enter a valid email address.",
        "Too many requests": "Too many attempts. Please wait a moment and try again.",
      };

      setError(
        errorMessages[errorMessage] || errorMessage || "Something went wrong. Please try again.",
      );
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen w-full flex-col bg-[#F3F4F6]">
      {/* Header with gradient */}
      <header className="bg-gradient-to-r from-[#1D4ED8] via-[#2563EB] to-[#1E3A8A] px-6 py-4 shadow-[0_4px_20px_rgba(37,99,235,0.3)]">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <a href="/" className="flex items-center gap-3">
            <img
              src="https://ucarecdn.com/2a5060b5-8e8f-4c51-8fa3-723daa3f457d/-/format/auto/"
              alt="TrukIQ Logo"
              className="w-12 h-12"
            />
            <span className="text-xl font-bold text-white">TrukIQ</span>
          </a>
          <a
            href="/account/signin"
            className="text-white/90 hover:text-white text-sm font-medium transition-colors"
          >
            Sign In
          </a>
        </div>
      </header>

      {/* Main content */}
      <div className="flex-1 flex items-center justify-center p-4 py-8">
        <form
          noValidate
          onSubmit={onSubmit}
          className="w-full max-w-md rounded-2xl bg-white p-8 shadow-[0_10px_30px_rgba(15,23,42,0.12)] border border-slate-100"
        >
          {/* TrukIQ Logo/Branding */}
          <div className="mb-8 text-center">
            <div className="mx-auto mb-4">
              <img
                src="https://ucarecdn.com/2a5060b5-8e8f-4c51-8fa3-723daa3f457d/-/format/auto/"
                alt="TrukIQ Logo"
                className="w-20 h-20 mx-auto"
              />
            </div>
            <h1 className="text-2xl font-bold text-slate-900">Join TrukIQ</h1>
            <p className="mt-2 text-sm text-slate-500">
              Start managing your fleet smarter
            </p>
          </div>

          <div className="space-y-5">
            <div className="space-y-2">
              <label className="block text-sm font-medium text-slate-700">
                Company Name
              </label>
              <div className="overflow-hidden rounded-xl border border-slate-200 bg-white px-4 py-3 focus-within:border-[#2563EB] focus-within:ring-2 focus-within:ring-[#2563EB]/20 transition-all">
                <input
                  required
                  name="companyName"
                  type="text"
                  value={companyName}
                  onChange={(e) => setCompanyName(e.target.value)}
                  placeholder="Enter your company name"
                  className="w-full bg-transparent text-base outline-none text-slate-900 placeholder:text-slate-400"
                />
              </div>
            </div>

            <div className="space-y-2">
              <label className="block text-sm font-medium text-slate-700">
                Business Email
              </label>
              <div
                className={`overflow-hidden rounded-xl border ${emailError ? "border-red-300" : "border-slate-200"} bg-white px-4 py-3 focus-within:border-[#2563EB] focus-within:ring-2 focus-within:ring-[#2563EB]/20 transition-all`}
              >
                <input
                  required
                  name="email"
                  type="email"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    validateEmail(e.target.value);
                  }}
                  placeholder="Enter your business email"
                  className="w-full bg-transparent text-base outline-none text-slate-900 placeholder:text-slate-400"
                />
              </div>
              {checkingEmail && (
                <div className="flex items-center text-xs text-[#2563EB]">
                  <div className="animate-spin mr-1 h-3 w-3 border border-[#2563EB] border-t-transparent rounded-full"></div>
                  Verifying email...
                </div>
              )}
              {emailError && <p className="text-xs text-red-500">{emailError}</p>}
            </div>

            <div className="space-y-2">
              <label className="block text-sm font-medium text-slate-700">
                Password
              </label>
              <div className="overflow-hidden rounded-xl border border-slate-200 bg-white px-4 py-3 focus-within:border-[#2563EB] focus-within:ring-2 focus-within:ring-[#2563EB]/20 transition-all">
                <input
                  required
                  name="password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full rounded-xl bg-transparent text-base outline-none text-slate-900 placeholder:text-slate-400"
                  placeholder="Create a secure password"
                />
              </div>
              <p className="text-xs text-slate-500">Minimum 8 characters</p>
            </div>

            {error && (
              <div className="rounded-xl bg-red-50 border border-red-100 p-4 text-sm text-red-600">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading || checkingEmail}
              className="w-full rounded-xl bg-[#2563EB] px-4 py-3.5 text-base font-medium text-white shadow-[0_10px_20px_rgba(37,99,235,0.35)] transition-all hover:bg-[#1D4ED8] hover:shadow-[0_12px_24px_rgba(37,99,235,0.4)] focus:outline-none focus:ring-2 focus:ring-[#2563EB] focus:ring-offset-2 disabled:opacity-50"
            >
              {loading ? "Creating Account..." : "Start Free Trial"}
            </button>

            <p className="text-center text-sm text-slate-600">
              Already have an account?{" "}
              <a
                href={`/account/signin${
                  typeof window !== "undefined" ? window.location.search : ""
                }`}
                className="text-[#2563EB] hover:text-[#1D4ED8] font-semibold"
              >
                Sign in here
              </a>
            </p>

            <p className="text-center text-xs text-slate-400">
              By signing up, you agree to our Terms of Service and Privacy Policy
            </p>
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
