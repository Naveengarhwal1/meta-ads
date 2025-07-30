import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { BarChart3, Zap, Target, TrendingUp, Eye, Lightbulb } from "lucide-react";

export default function Landing() {
  const handleLogin = () => {
    window.location.href = "/api/login";
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100">
      {/* Header */}
      <header className="border-b bg-white/80 backdrop-blur-sm">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="w-8 h-8 bg-gradient-to-br from-primary to-secondary rounded-lg flex items-center justify-center">
              <Zap className="h-5 w-5 text-white" />
            </div>
            <span className="text-xl font-bold text-gray-900">Meta Ads Copilot</span>
          </div>
          <Button onClick={handleLogin} className="gradient-bg hover:opacity-90">
            Sign In
          </Button>
        </div>
      </header>

      {/* Hero Section */}
      <main className="container mx-auto px-4 py-16">
        <div className="text-center max-w-4xl mx-auto mb-16">
          <Badge variant="secondary" className="mb-4">
            AI-Powered Meta Ads Analytics
          </Badge>
          <h1 className="text-5xl font-bold text-gray-900 mb-6 leading-tight">
            Launch Winning Meta Ads with
            <span className="bg-gradient-to-r from-primary to-secondary bg-clip-text text-transparent"> AI Insights</span>
          </h1>
          <p className="text-xl text-gray-600 mb-8 leading-relaxed">
            Dive deep into every creative, break down 100s of elements, and combine with performance data 
            to build your winning playbook. Get AI-powered recommendations on what to launch next.
          </p>
          <Button 
            onClick={handleLogin} 
            size="lg" 
            className="gradient-bg hover:opacity-90 text-lg px-8 py-3"
          >
            Get Started Free
          </Button>
        </div>

        {/* Features Grid */}
        <div className="grid md:grid-cols-3 gap-8 mb-16">
          <Card className="border-0 shadow-lg card-hover">
            <CardHeader className="text-center">
              <div className="w-12 h-12 bg-primary/10 rounded-lg flex items-center justify-center mx-auto mb-4">
                <Eye className="h-6 w-6 text-primary" />
              </div>
              <CardTitle>Creative Deep Dive</CardTitle>
              <CardDescription>
                Analyze every creative element - images, videos, copy, CTAs - to understand what drives performance
              </CardDescription>
            </CardHeader>
          </Card>

          <Card className="border-0 shadow-lg card-hover">
            <CardHeader className="text-center">
              <div className="w-12 h-12 bg-secondary/10 rounded-lg flex items-center justify-center mx-auto mb-4">
                <Target className="h-6 w-6 text-secondary" />
              </div>
              <CardTitle>Winning Playbook</CardTitle>
              <CardDescription>
                Build your brand's playbook with proven hooks, messaging, formats, and strategies that work
              </CardDescription>
            </CardHeader>
          </Card>

          <Card className="border-0 shadow-lg card-hover">
            <CardHeader className="text-center">
              <div className="w-12 h-12 bg-accent/10 rounded-lg flex items-center justify-center mx-auto mb-4">
                <Lightbulb className="h-6 w-6 text-accent" />
              </div>
              <CardTitle>AI Recommendations</CardTitle>
              <CardDescription>
                Get detailed creative briefs every week to help your team ship out winning ads faster than ever
              </CardDescription>
            </CardHeader>
          </Card>
        </div>

        {/* Key Benefits */}
        <Card className="border-0 shadow-lg mb-16">
          <CardHeader className="text-center">
            <CardTitle className="text-3xl mb-4">Everything You Need to Scale Your Meta Ads</CardTitle>
            <CardDescription className="text-lg">
              From data extraction to AI-powered insights, we handle the complex stuff so you can focus on growing your business
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid md:grid-cols-2 gap-8">
              <div className="space-y-4">
                <div className="flex items-start space-x-3">
                  <div className="w-6 h-6 bg-green-100 rounded-full flex items-center justify-center flex-shrink-0 mt-1">
                    <div className="w-2 h-2 bg-green-600 rounded-full"></div>
                  </div>
                  <div>
                    <h4 className="font-semibold text-gray-900">Comprehensive Data Extraction</h4>
                    <p className="text-gray-600">Connect all your Meta ad accounts and automatically sync campaigns, creatives, and performance data</p>
                  </div>
                </div>
                <div className="flex items-start space-x-3">
                  <div className="w-6 h-6 bg-green-100 rounded-full flex items-center justify-center flex-shrink-0 mt-1">
                    <div className="w-2 h-2 bg-green-600 rounded-full"></div>
                  </div>
                  <div>
                    <h4 className="font-semibold text-gray-900">Real-time Performance Tracking</h4>
                    <p className="text-gray-600">Monitor ROAS, CTR, conversions, and other key metrics across all your campaigns</p>
                  </div>
                </div>
                <div className="flex items-start space-x-3">
                  <div className="w-6 h-6 bg-green-100 rounded-full flex items-center justify-center flex-shrink-0 mt-1">
                    <div className="w-2 h-2 bg-green-600 rounded-full"></div>
                  </div>
                  <div>
                    <h4 className="font-semibold text-gray-900">Creative Element Analysis</h4>
                    <p className="text-gray-600">Break down every image, video, headline, and CTA to identify winning patterns</p>
                  </div>
                </div>
              </div>
              <div className="space-y-4">
                <div className="flex items-start space-x-3">
                  <div className="w-6 h-6 bg-green-100 rounded-full flex items-center justify-center flex-shrink-0 mt-1">
                    <div className="w-2 h-2 bg-green-600 rounded-full"></div>
                  </div>
                  <div>
                    <h4 className="font-semibold text-gray-900">AI-Powered Insights</h4>
                    <p className="text-gray-600">Get actionable recommendations on budget allocation, audience targeting, and creative optimization</p>
                  </div>
                </div>
                <div className="flex items-start space-x-3">
                  <div className="w-6 h-6 bg-green-100 rounded-full flex items-center justify-center flex-shrink-0 mt-1">
                    <div className="w-2 h-2 bg-green-600 rounded-full"></div>
                  </div>
                  <div>
                    <h4 className="font-semibold text-gray-900">Automated Reporting</h4>
                    <p className="text-gray-600">Weekly creative briefs and performance reports delivered directly to your team</p>
                  </div>
                </div>
                <div className="flex items-start space-x-3">
                  <div className="w-6 h-6 bg-green-100 rounded-full flex items-center justify-center flex-shrink-0 mt-1">
                    <div className="w-2 h-2 bg-green-600 rounded-full"></div>
                  </div>
                  <div>
                    <h4 className="font-semibold text-gray-900">Scalable Infrastructure</h4>
                    <p className="text-gray-600">Built to handle multiple ad accounts and large volumes of data with enterprise-grade security</p>
                  </div>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* CTA Section */}
        <div className="text-center bg-gradient-to-r from-primary to-secondary rounded-2xl p-12 text-white">
          <h2 className="text-3xl font-bold mb-4">Ready to Transform Your Meta Ads Strategy?</h2>
          <p className="text-xl mb-8 opacity-90">
            Join thousands of marketers who are already using AI to scale their advertising success
          </p>
          <Button 
            onClick={handleLogin}
            size="lg" 
            variant="secondary"
            className="bg-white text-primary hover:bg-gray-50 text-lg px-8 py-3"
          >
            Start Your Free Trial
          </Button>
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t bg-white mt-16">
        <div className="container mx-auto px-4 py-8">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="flex items-center space-x-3">
              <div className="w-6 h-6 bg-gradient-to-br from-primary to-secondary rounded-lg flex items-center justify-center">
                <Zap className="h-4 w-4 text-white" />
              </div>
              <span className="font-semibold text-gray-900">Meta Ads Copilot</span>
            </div>
            <div className="flex flex-col sm:flex-row items-center gap-4 text-sm">
              <p className="text-gray-600">
                © 2025 Meta Ads Copilot. Built for performance marketers.
              </p>
              <div className="flex gap-4">
                <a 
                  href="/privacy-policy"
                  className="text-gray-600 hover:text-gray-900 transition-colors"
                >
                  Privacy Policy
                </a>
                <a 
                  href="/terms-of-service"
                  className="text-gray-600 hover:text-gray-900 transition-colors"
                >
                  Terms of Service
                </a>
                <a 
                  href="mailto:support@metaadscopilot.com"
                  className="text-gray-600 hover:text-gray-900 transition-colors"
                >
                  Contact
                </a>
              </div>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
