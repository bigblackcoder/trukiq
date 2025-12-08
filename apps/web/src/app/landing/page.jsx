"use client";

import { useState } from "react";
import { Link } from "react-router-dom";
import {
  Truck,
  BarChart3,
  Calculator,
  Sparkles,
  Shield,
  Clock,
  DollarSign,
  TrendingUp,
  MapPin,
  Fuel,
  CheckCircle2,
  XCircle,
  ChevronRight,
  Menu,
  X,
  ArrowRight,
  Zap,
  Star
} from "lucide-react";

export default function LandingPage() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <div className="min-h-screen bg-white antialiased">
      {/* Navigation - Premium glassmorphism header */}
      <nav className="flex justify-between items-center px-6 md:px-12 lg:px-16 py-4 bg-white/80 backdrop-blur-xl sticky top-0 z-50 border-b border-gray-100/50 shadow-[0_2px_20px_-5px_rgba(0,0,0,0.05)]">
        <Link to="/landing" className="flex items-center group">
          <img
            src="https://ucarecdn.com/2a5060b5-8e8f-4c51-8fa3-723daa3f457d/-/format/auto/"
            alt="TrukIQ Logo"
            className="w-24 h-24 md:w-28 md:h-28 transition-transform duration-300 group-hover:scale-105"
          />
        </Link>

        {/* Desktop Nav */}
        <div className="hidden md:flex items-center gap-10">
          <a href="#features" className="text-gray-600 hover:text-gray-900 font-medium transition-colors duration-200 text-[15px]">Features</a>
          <a href="#how-it-works" className="text-gray-600 hover:text-gray-900 font-medium transition-colors duration-200 text-[15px]">How It Works</a>
          <a href="#pricing" className="text-gray-600 hover:text-gray-900 font-medium transition-colors duration-200 text-[15px]">Pricing</a>
          <Link to="/account/signin" className="text-gray-600 hover:text-gray-900 font-medium transition-colors duration-200 text-[15px]">Sign In</Link>
          <Link
            to="/account/signup"
            className="bg-gradient-to-r from-blue-600 to-blue-700 text-white px-7 py-3 rounded-xl font-semibold hover:from-blue-700 hover:to-blue-800 transition-all duration-300 shadow-lg shadow-blue-600/25 hover:shadow-xl hover:shadow-blue-600/30 hover:-translate-y-0.5 text-[15px]"
          >
            Get Started Free
          </Link>
        </div>

        {/* Mobile Menu Button */}
        <button
          className="md:hidden p-2.5 rounded-xl hover:bg-gray-100 transition-colors"
          onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
        >
          {mobileMenuOpen ? <X size={24} className="text-gray-700" /> : <Menu size={24} className="text-gray-700" />}
        </button>
      </nav>

      {/* Mobile Menu */}
      {mobileMenuOpen && (
        <div className="md:hidden bg-white/95 backdrop-blur-xl border-b border-gray-100 px-6 py-6 space-y-4 shadow-lg">
          <a href="#features" className="block text-gray-700 font-medium py-2">Features</a>
          <a href="#how-it-works" className="block text-gray-700 font-medium py-2">How It Works</a>
          <a href="#pricing" className="block text-gray-700 font-medium py-2">Pricing</a>
          <Link to="/account/signin" className="block text-gray-700 font-medium py-2">Sign In</Link>
          <Link
            to="/account/signup"
            className="block bg-gradient-to-r from-blue-600 to-blue-700 text-white px-6 py-3.5 rounded-xl font-semibold text-center mt-4 shadow-lg shadow-blue-600/25"
          >
            Get Started Free
          </Link>
        </div>
      )}

      {/* Hero Section - Premium design */}
      <section className="relative overflow-hidden bg-gradient-to-br from-slate-50 via-blue-50/40 to-white px-6 md:px-12 lg:px-16 py-24 md:py-36">
        {/* Subtle background pattern */}
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-blue-100/40 via-transparent to-transparent"></div>
        <div className="absolute top-20 right-20 w-72 h-72 bg-blue-200/30 rounded-full blur-3xl"></div>
        <div className="absolute bottom-20 left-20 w-96 h-96 bg-indigo-200/20 rounded-full blur-3xl"></div>

        <div className="max-w-5xl mx-auto text-center relative z-10">
          <div className="inline-flex items-center gap-2.5 bg-gradient-to-r from-blue-50 to-indigo-50 text-blue-700 px-5 py-2.5 rounded-full text-sm font-semibold mb-8 border border-blue-100/50 shadow-sm">
            <Sparkles size={16} className="text-blue-500" />
            AI-Powered Trucking Intelligence
          </div>

          <h1 className="text-5xl md:text-7xl font-bold text-gray-900 mb-8 leading-[1.1] tracking-tight">
            Stop Guessing.
            <br />
            <span className="bg-gradient-to-r from-blue-600 via-blue-600 to-indigo-600 bg-clip-text text-transparent">Start Earning More.</span>
          </h1>

          <p className="text-lg md:text-xl text-gray-600 max-w-3xl mx-auto mb-12 leading-relaxed font-medium">
            TrukIQ is the intelligent trucking ecosystem that helps owner-operators and small fleets
            maximize profits, reduce costs, and make data-driven decisions — all in one powerful platform.
          </p>

          <div className="flex flex-col sm:flex-row gap-5 justify-center">
            <Link
              to="/account/signup"
              className="group bg-gradient-to-r from-blue-600 to-blue-700 text-white px-10 py-4.5 rounded-2xl font-semibold text-lg hover:from-blue-700 hover:to-blue-800 transition-all duration-300 shadow-xl shadow-blue-600/30 hover:shadow-2xl hover:shadow-blue-600/40 flex items-center justify-center gap-3 hover:-translate-y-1"
            >
              Start Your Free Trial
              <ArrowRight size={20} className="group-hover:translate-x-1 transition-transform duration-300" />
            </Link>
            <a
              href="#how-it-works"
              className="group bg-white text-gray-700 px-10 py-4.5 rounded-2xl font-semibold text-lg border-2 border-gray-200 hover:border-blue-300 hover:bg-blue-50/50 transition-all duration-300 flex items-center justify-center gap-2 shadow-sm hover:shadow-md"
            >
              See How It Works
            </a>
          </div>

          <div className="flex items-center justify-center gap-6 mt-10 text-gray-500 text-sm font-medium">
            <span className="flex items-center gap-2">
              <CheckCircle2 size={16} className="text-green-500" />
              No credit card required
            </span>
            <span className="flex items-center gap-2">
              <CheckCircle2 size={16} className="text-green-500" />
              14-day free trial
            </span>
            <span className="hidden sm:flex items-center gap-2">
              <CheckCircle2 size={16} className="text-green-500" />
              Cancel anytime
            </span>
          </div>
        </div>
      </section>

      {/* Problem/Solution Comparison - Enhanced */}
      <section className="px-6 md:px-12 lg:px-16 py-24 max-w-7xl mx-auto">
        <div className="text-center mb-16">
          <h2 className="text-4xl md:text-5xl font-bold text-gray-900 mb-5 tracking-tight">
            The Old Way vs. The TrukIQ Way
          </h2>
          <p className="text-gray-600 max-w-2xl mx-auto text-lg font-medium">
            See how TrukIQ transforms the way you run your trucking business
          </p>
        </div>

        <div className="grid md:grid-cols-2 gap-8 lg:gap-12">
          {/* Old Way */}
          <div className="bg-gradient-to-br from-red-50 to-rose-50 border border-red-100 rounded-3xl p-8 lg:p-10 shadow-sm hover:shadow-lg transition-shadow duration-300">
            <h3 className="text-xl font-bold text-gray-900 mb-8 flex items-center gap-3">
              <div className="w-10 h-10 bg-red-100 rounded-xl flex items-center justify-center">
                <XCircle className="text-red-500" size={22} />
              </div>
              The Old Way
            </h3>
            <ul className="space-y-5">
              {[
                "Manually calculating fuel costs with spreadsheets",
                "Guessing which loads are actually profitable",
                "No visibility into real-time truck performance",
                "Reactive maintenance leading to breakdowns",
                "Hours spent on paperwork and compliance"
              ].map((item, i) => (
                <li key={i} className="flex items-start gap-4 text-gray-700">
                  <XCircle className="text-red-400 mt-0.5 flex-shrink-0" size={20} />
                  <span className="font-medium">{item}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* New Way */}
          <div className="bg-gradient-to-br from-emerald-50 to-green-50 border border-emerald-100 rounded-3xl p-8 lg:p-10 shadow-sm hover:shadow-lg transition-shadow duration-300">
            <h3 className="text-xl font-bold text-gray-900 mb-8 flex items-center gap-3">
              <div className="w-10 h-10 bg-emerald-100 rounded-xl flex items-center justify-center">
                <CheckCircle2 className="text-emerald-500" size={22} />
              </div>
              The TrukIQ Way
            </h3>
            <ul className="space-y-5">
              {[
                "AI automatically tracks and optimizes fuel costs",
                "See true profit per mile on every load instantly",
                "Real-time fleet dashboard with live telemetry",
                "Predictive maintenance alerts before problems occur",
                "Automated compliance and digital documentation"
              ].map((item, i) => (
                <li key={i} className="flex items-start gap-4 text-gray-700">
                  <CheckCircle2 className="text-emerald-500 mt-0.5 flex-shrink-0" size={20} />
                  <span className="font-medium">{item}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* Value Proposition Box - Enhanced */}
      <section className="px-6 md:px-12 lg:px-16 py-12">
        <div className="max-w-4xl mx-auto bg-gradient-to-r from-amber-50 via-orange-50 to-yellow-50 border border-amber-200/60 rounded-3xl p-8 lg:p-10 shadow-sm">
          <div className="flex items-start gap-4 mb-6">
            <div className="w-12 h-12 bg-amber-100 rounded-2xl flex items-center justify-center flex-shrink-0">
              <DollarSign size={24} className="text-amber-600" />
            </div>
            <div>
              <h3 className="text-xl font-bold text-gray-900 mb-1">See Your True Profitability</h3>
              <p className="text-gray-600 text-sm">Real insights from real calculations</p>
            </div>
          </div>
          <p className="text-gray-700 mb-6 text-lg leading-relaxed">
            Many owner-operators discover their <strong className="text-gray-900">actual cost per mile is 15-25% higher</strong> than they estimated
            when factoring in deadhead miles, fuel price variations, and maintenance costs. TrukIQ's load analysis tool
            shows you the <strong className="text-amber-700">true profit on every load</strong> before you accept it, helping you make
            smarter decisions that directly impact your bottom line.
          </p>
          <div className="bg-white rounded-2xl p-5 inline-flex items-center gap-4 shadow-sm border border-amber-100">
            <div className="w-12 h-12 bg-green-100 rounded-xl flex items-center justify-center">
              <TrendingUp className="text-green-600" size={24} />
            </div>
            <div>
              <span className="text-3xl font-bold text-green-600">Know Before You Go</span>
              <p className="text-gray-600 text-sm font-medium">Make data-driven load decisions</p>
            </div>
          </div>
        </div>
      </section>

      {/* Features Grid - Premium cards */}
      <section id="features" className="px-6 md:px-12 lg:px-16 py-24 bg-gradient-to-b from-slate-50 to-white">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-4xl md:text-5xl font-bold text-gray-900 mb-5 tracking-tight">
              Everything You Need to Run Smarter
            </h2>
            <p className="text-gray-600 max-w-2xl mx-auto text-lg font-medium">
              Powerful tools designed specifically for owner-operators and small fleets
            </p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-8">
            {[
              {
                icon: BarChart3,
                title: "AI-Powered Insights",
                description: "Get personalized recommendations to optimize routes, reduce fuel costs, and maximize earnings.",
                gradient: "from-blue-500 to-indigo-600"
              },
              {
                icon: Calculator,
                title: "Load Profitability Calculator",
                description: "Know your true profit on every load before you accept. Factor in fuel, tolls, deadhead, and more.",
                gradient: "from-violet-500 to-purple-600"
              },
              {
                icon: Fuel,
                title: "Fuel Cost Tracking",
                description: "Automatic fuel tracking with smart suggestions for cheapest fill-ups along your route.",
                gradient: "from-emerald-500 to-teal-600"
              },
              {
                icon: Truck,
                title: "Fleet Management",
                description: "Manage your entire fleet from one dashboard. Track maintenance, inspections, and performance.",
                gradient: "from-orange-500 to-red-600"
              },
              {
                icon: MapPin,
                title: "Smart Route Planning",
                description: "Truck-specific routing that accounts for weight limits, height restrictions, and fuel efficiency.",
                gradient: "from-cyan-500 to-blue-600"
              },
              {
                icon: TrendingUp,
                title: "Profit Analytics",
                description: "See exactly where your money goes. Weekly and monthly reports show your real profit margins.",
                gradient: "from-pink-500 to-rose-600"
              }
            ].map((feature, i) => (
              <div key={i} className="group bg-white p-8 rounded-3xl shadow-sm border border-gray-100 hover:shadow-xl hover:border-gray-200 transition-all duration-300 hover:-translate-y-1">
                <div className={`w-14 h-14 bg-gradient-to-br ${feature.gradient} rounded-2xl flex items-center justify-center mb-6 shadow-lg group-hover:scale-110 transition-transform duration-300`}>
                  <feature.icon className="text-white" size={26} />
                </div>
                <h3 className="text-xl font-bold text-gray-900 mb-3">{feature.title}</h3>
                <p className="text-gray-600 leading-relaxed">{feature.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How It Works - Enhanced */}
      <section id="how-it-works" className="px-6 md:px-12 lg:px-16 py-24 max-w-7xl mx-auto">
        <div className="text-center mb-16">
          <h2 className="text-4xl md:text-5xl font-bold text-gray-900 mb-5 tracking-tight">
            Get Started in Minutes
          </h2>
          <p className="text-gray-600 max-w-2xl mx-auto text-lg font-medium">
            No complicated setup. No hardware required. Just sign up and start saving.
          </p>
        </div>

        <div className="grid md:grid-cols-3 gap-8 lg:gap-12">
          {[
            {
              step: "1",
              title: "Create Your Account",
              description: "Sign up in 30 seconds. Add your truck info and you're ready to go."
            },
            {
              step: "2",
              title: "Connect Your Data",
              description: "Link your fuel cards, ELD, or manually enter data. TrukIQ learns your patterns."
            },
            {
              step: "3",
              title: "Start Earning More",
              description: "Get instant insights on every load. Watch your profits grow week over week."
            }
          ].map((item, i) => (
            <div key={i} className="text-center group">
              <div className="relative inline-block mb-8">
                <div className="w-20 h-20 bg-gradient-to-br from-blue-600 to-indigo-600 text-white rounded-2xl flex items-center justify-center text-3xl font-bold shadow-xl shadow-blue-600/30 group-hover:scale-110 transition-transform duration-300">
                  {item.step}
                </div>
                {i < 2 && (
                  <div className="hidden md:block absolute top-1/2 -right-[calc(50%+2rem)] w-[calc(100%-1rem)] h-0.5 bg-gradient-to-r from-blue-200 to-transparent"></div>
                )}
              </div>
              <h3 className="text-xl font-bold text-gray-900 mb-3">{item.title}</h3>
              <p className="text-gray-600 leading-relaxed max-w-xs mx-auto">{item.description}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Trust Indicators - Enhanced */}
      <section className="px-6 md:px-12 lg:px-16 py-20 bg-gradient-to-r from-slate-900 via-slate-800 to-slate-900 text-white relative overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] from-blue-900/20 via-transparent to-transparent"></div>
        <div className="max-w-7xl mx-auto relative z-10">
          <div className="text-center mb-12">
            <h2 className="text-3xl md:text-4xl font-bold mb-4">Built for Owner-Operators Like You</h2>
            <p className="text-gray-300 text-lg max-w-2xl mx-auto">
              Join the early community of drivers who are taking control of their profitability
            </p>
          </div>
          <div className="grid md:grid-cols-3 gap-10 text-center">
            {[
              { value: "100%", label: "Free to Start", icon: "✓" },
              { value: "5 min", label: "Quick Setup", icon: "⚡" },
              { value: "24/7", label: "Always Available", icon: "🌙" }
            ].map((stat, i) => (
              <div key={i} className="group">
                <div className="text-5xl font-bold bg-gradient-to-r from-blue-400 to-cyan-400 bg-clip-text text-transparent mb-3 group-hover:scale-110 transition-transform duration-300">{stat.value}</div>
                <div className="text-gray-400 font-medium">{stat.label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Pricing Preview - Premium cards */}
      <section id="pricing" className="px-6 md:px-12 lg:px-16 py-24 max-w-7xl mx-auto">
        <div className="text-center mb-16">
          <h2 className="text-4xl md:text-5xl font-bold text-gray-900 mb-5 tracking-tight">
            Simple, Transparent Pricing
          </h2>
          <p className="text-gray-600 max-w-2xl mx-auto text-lg font-medium">
            Start free. Upgrade when you're ready. No hidden fees, ever.
          </p>
        </div>

        <div className="grid md:grid-cols-3 gap-8 max-w-5xl mx-auto">
          {/* Free */}
          <div className="bg-white border-2 border-gray-100 rounded-3xl p-8 lg:p-10 shadow-sm hover:shadow-xl transition-all duration-300 hover:-translate-y-1">
            <h3 className="text-xl font-bold text-gray-900 mb-2">Starter</h3>
            <div className="text-5xl font-bold text-gray-900 mb-2">
              $0<span className="text-lg text-gray-400 font-medium">/month</span>
            </div>
            <p className="text-gray-500 mb-8 font-medium">Perfect for trying TrukIQ</p>
            <ul className="space-y-4 mb-10">
              {["1 truck", "Basic load calculator", "Weekly insights", "Community support"].map((item, i) => (
                <li key={i} className="flex items-center gap-3 text-gray-700">
                  <CheckCircle2 className="text-emerald-500 flex-shrink-0" size={20} />
                  <span className="font-medium">{item}</span>
                </li>
              ))}
            </ul>
            <Link
              to="/account/signup"
              className="block w-full text-center bg-gray-100 text-gray-800 px-6 py-4 rounded-xl font-semibold hover:bg-gray-200 transition-all duration-300"
            >
              Get Started
            </Link>
          </div>

          {/* Pro */}
          <div className="relative bg-gradient-to-br from-blue-600 to-indigo-700 text-white rounded-3xl p-8 lg:p-10 transform md:scale-105 shadow-2xl shadow-blue-600/30">
            <div className="absolute -top-4 left-1/2 -translate-x-1/2 bg-gradient-to-r from-amber-400 to-orange-400 text-gray-900 text-sm px-4 py-1.5 rounded-full font-bold shadow-lg">
              Most Popular
            </div>
            <h3 className="text-xl font-bold mb-2 mt-2">Pro</h3>
            <div className="text-5xl font-bold mb-2">
              $29<span className="text-lg opacity-60 font-medium">/month</span>
            </div>
            <p className="opacity-80 mb-8 font-medium">For serious owner-operators</p>
            <ul className="space-y-4 mb-10">
              {["Up to 5 trucks", "Advanced analytics", "AI recommendations", "Priority support", "Route optimization"].map((item, i) => (
                <li key={i} className="flex items-center gap-3">
                  <CheckCircle2 className="text-white flex-shrink-0" size={20} />
                  <span className="font-medium">{item}</span>
                </li>
              ))}
            </ul>
            <Link
              to="/account/signup"
              className="block w-full text-center bg-white text-blue-600 px-6 py-4 rounded-xl font-bold hover:bg-blue-50 transition-all duration-300 shadow-lg"
            >
              Start Free Trial
            </Link>
          </div>

          {/* Fleet */}
          <div className="bg-white border-2 border-gray-100 rounded-3xl p-8 lg:p-10 shadow-sm hover:shadow-xl transition-all duration-300 hover:-translate-y-1">
            <h3 className="text-xl font-bold text-gray-900 mb-2">Fleet</h3>
            <div className="text-5xl font-bold text-gray-900 mb-2">
              $99<span className="text-lg text-gray-400 font-medium">/month</span>
            </div>
            <p className="text-gray-500 mb-8 font-medium">For growing fleets</p>
            <ul className="space-y-4 mb-10">
              {["Unlimited trucks", "Team management", "Custom reports", "API access", "Dedicated support"].map((item, i) => (
                <li key={i} className="flex items-center gap-3 text-gray-700">
                  <CheckCircle2 className="text-emerald-500 flex-shrink-0" size={20} />
                  <span className="font-medium">{item}</span>
                </li>
              ))}
            </ul>
            <Link
              to="/account/signup"
              className="block w-full text-center bg-gray-100 text-gray-800 px-6 py-4 rounded-xl font-semibold hover:bg-gray-200 transition-all duration-300"
            >
              Contact Sales
            </Link>
          </div>
        </div>
      </section>

      {/* Final CTA - Enhanced */}
      <section className="px-6 md:px-12 lg:px-16 py-24 bg-gradient-to-r from-blue-600 via-blue-700 to-indigo-700 text-white relative overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_bottom_right,_var(--tw-gradient-stops))] from-indigo-500/30 via-transparent to-transparent"></div>
        <div className="max-w-4xl mx-auto text-center relative z-10">
          <div className="inline-flex items-center gap-2 bg-white/10 backdrop-blur-sm px-4 py-2 rounded-full text-sm font-semibold mb-8 border border-white/20">
            <Zap size={16} />
            Start earning more today
          </div>
          <h2 className="text-4xl md:text-5xl font-bold mb-6 tracking-tight">
            Ready to Maximize Your Profits?
          </h2>
          <p className="text-xl opacity-90 mb-10 max-w-2xl mx-auto leading-relaxed">
            Start making smarter load decisions today.
            Sign up for free — no credit card required.
          </p>
          <Link
            to="/account/signup"
            className="group inline-flex items-center gap-3 bg-white text-blue-600 px-10 py-5 rounded-2xl font-bold text-lg hover:bg-blue-50 transition-all duration-300 shadow-2xl hover:-translate-y-1"
          >
            Start Your Free Trial
            <ArrowRight size={20} className="group-hover:translate-x-1 transition-transform duration-300" />
          </Link>
        </div>
      </section>

      {/* Footer - White background like header */}
      <footer className="px-6 md:px-12 lg:px-16 py-12 bg-white border-t border-gray-100">
        <div className="max-w-7xl mx-auto">
          <div className="flex flex-col md:flex-row justify-between items-center gap-8">
            <div className="flex items-center">
              <img
                src="https://ucarecdn.com/2a5060b5-8e8f-4c51-8fa3-723daa3f457d/-/format/auto/"
                alt="TrukIQ Logo"
                className="w-24 h-24 md:w-28 md:h-28"
              />
            </div>

            <div className="flex flex-wrap justify-center gap-8 text-sm font-medium">
              <a href="#" className="text-gray-600 hover:text-gray-900 transition-colors duration-200">Privacy Policy</a>
              <a href="#" className="text-gray-600 hover:text-gray-900 transition-colors duration-200">Terms of Service</a>
              <a href="#" className="text-gray-600 hover:text-gray-900 transition-colors duration-200">Contact</a>
              <a href="#" className="text-gray-600 hover:text-gray-900 transition-colors duration-200">Support</a>
            </div>
          </div>

          <div className="mt-10 pt-8 border-t border-gray-100 text-center text-sm text-gray-500 font-medium">
            © {new Date().getFullYear()} TrukIQ. All rights reserved.
          </div>
        </div>
      </footer>
    </div>
  );
}
