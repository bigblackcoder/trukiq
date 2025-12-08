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
      const errorMessages = {
        OAuthSignin:
          "Couldn't start sign-up. Please try again or use a different method.",
        OAuthCallback: "Sign-up failed after redirecting. Please try again.",
        OAuthCreateAccount:
          "Couldn't create an account with this sign-up option. Try another one.",
        EmailCreateAccount:
          "This email can't be used. It may already be registered.",
        Callback: "Something went wrong during sign-up. Please try again.",
        OAuthAccountNotLinked:
          "This account is linked to a different sign-in method. Try using that instead.",
        CredentialsSignin:
          "Invalid email or password. If you already have an account, try signing in instead.",
        AccessDenied: "You don't have permission to sign up.",
        Configuration:
          "Sign-up isn't working right now. Please try again later.",
        Verification: "Your sign-up link has expired. Request a new one.",
      };

      setError(
        errorMessages[err.message] || "Something went wrong. Please try again.",
      );
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen w-full flex-col bg-[#F3F4F6]">
      {/* Header with gradient */}
      <header className="bg-gradient-to-r from-[#1D4ED8] via-[#2563EB] to-[#1E3A8A] px-6 py-4 shadow-[0_4px_20px_rgba(37,99,235,0.3)]">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <a href="/" className="flex items-center">
            <img
              src="https://ucarecdn.com/2a5060b5-8e8f-4c51-8fa3-723daa3f457d/-/format/auto/"
              alt="TrukIQ Logo"
              className="w-20 h-20 md:w-24 md:h-24"
            />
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
                className="w-32 h-32 md:w-40 md:h-40 mx-auto"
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
      <footer className="py-8 px-6 text-center">
        <div className="flex flex-col items-center gap-4">
          <img
            src="https://ucarecdn.com/2a5060b5-8e8f-4c51-8fa3-723daa3f457d/-/format/auto/"
            alt="TrukIQ Logo"
            className="w-32 h-32"
          />
          <p className="text-sm text-slate-500">&copy; {new Date().getFullYear()} All rights reserved.</p>
        </div>
      </footer>
    </div>
  );
}

export default MainComponent;
