"use client";

import { AppShell } from "@/components/layout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  HelpCircle,
  BookOpen,
  MessageCircle,
  Mail,
  FileText,
  Shield,
  CreditCard,
  Truck,
  Sparkles,
} from "lucide-react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";

export default function HelpPage() {
  return (
    <AppShell title="Help & Support">
      <div className="p-4 md:p-6 space-y-6 max-w-4xl mx-auto">
        {/* Header */}
        <div className="text-center space-y-2">
          <h1 className="text-3xl font-bold text-foreground">Help & Support</h1>
          <p className="text-muted-foreground">
            Find answers to common questions and get the help you need
          </p>
        </div>

        {/* Quick Links */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <BookOpen className="w-5 h-5" />
                Getting Started
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              <p className="text-sm text-muted-foreground">
                New to TrukIQ? Learn the basics of using our platform.
              </p>
              <ul className="text-sm space-y-1 text-muted-foreground list-disc list-inside">
                <li>How to add your first truck</li>
                <li>Understanding the dashboard</li>
                <li>Using the AI Feed</li>
                <li>Setting up integrations</li>
              </ul>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Truck className="w-5 h-5" />
                Features
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              <p className="text-sm text-muted-foreground">
                Learn about TrukIQ's powerful features.
              </p>
              <ul className="text-sm space-y-1 text-muted-foreground list-disc list-inside">
                <li>AI-powered load recommendations</li>
                <li>Fleet management</li>
                <li>Fuel cost tracking</li>
                <li>Weight calculator</li>
              </ul>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Sparkles className="w-5 h-5" />
                AI Feed
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              <p className="text-sm text-muted-foreground">
                Get the most out of our AI-powered load recommendations.
              </p>
              <ul className="text-sm space-y-1 text-muted-foreground list-disc list-inside">
                <li>Understanding recommendations</li>
                <li>Accepting and rejecting loads</li>
                <li>Usage limits and subscriptions</li>
                <li>Improving prediction accuracy</li>
              </ul>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <CreditCard className="w-5 h-5" />
                Billing & Plans
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              <p className="text-sm text-muted-foreground">
                Questions about pricing and subscriptions.
              </p>
              <ul className="text-sm space-y-1 text-muted-foreground list-disc list-inside">
                <li>View pricing plans</li>
                <li>Upgrade your account</li>
                <li>Billing questions</li>
                <li>Cancel subscription</li>
              </ul>
            </CardContent>
          </Card>
        </div>

        {/* FAQ Section */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <HelpCircle className="w-5 h-5" />
              Frequently Asked Questions
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <h3 className="font-semibold mb-1">How do I add my trucks to TrukIQ?</h3>
              <p className="text-sm text-muted-foreground">
                Go to the Fleet page and click "Add Truck". Enter your truck's information including make, model, and VIN.
              </p>
            </div>
            <div>
              <h3 className="font-semibold mb-1">What are the usage limits for free accounts?</h3>
              <p className="text-sm text-muted-foreground">
                Free accounts can analyze up to 3 loads per month. Upgrade to Pro for unlimited analyses and advanced features.
              </p>
            </div>
            <div>
              <h3 className="font-semibold mb-1">How accurate are the AI predictions?</h3>
              <p className="text-sm text-muted-foreground">
                Our AI learns from your completed trips to improve accuracy. The more data you provide, the better the predictions become.
              </p>
            </div>
            <div>
              <h3 className="font-semibold mb-1">Can I integrate with my ELD system?</h3>
              <p className="text-sm text-muted-foreground">
                Yes! Go to Settings → Integrations to connect your ELD system. We support Samsara and other major providers.
              </p>
            </div>
          </CardContent>
        </Card>

        {/* Contact Support */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <MessageCircle className="w-5 h-5" />
              Still Need Help?
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-sm text-muted-foreground">
              Can't find what you're looking for? Our support team is here to help.
            </p>
            <div className="flex flex-col sm:flex-row gap-3">
              <Button asChild variant="default">
                <a href="mailto:support@trukiq.com">
                  <Mail className="w-4 h-4 mr-2" />
                  Email Support
                </a>
              </Button>
              <Button asChild variant="outline">
                <Link to="/account/profile">
                  <FileText className="w-4 h-4 mr-2" />
                  View Documentation
                </Link>
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Legal Links */}
        <div className="flex flex-wrap justify-center gap-4 text-sm text-muted-foreground">
          <a href="#" className="hover:text-foreground transition-colors">Privacy Policy</a>
          <a href="#" className="hover:text-foreground transition-colors">Terms of Service</a>
          <a href="#" className="hover:text-foreground transition-colors">Cookie Policy</a>
        </div>
      </div>
    </AppShell>
  );
}

