import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { useAuth } from "@/hooks/useAuth";
import { AppLayout } from "@/components/layout/app-layout";
import { AdAccountProvider } from "@/contexts/AdAccountContext";
import { ErrorBoundary } from "@/components/ErrorBoundary";
import Landing from "@/pages/landing";
import Dashboard from "@/pages/dashboard";
import MetaOAuth from "@/pages/meta-oauth";
import AdAccounts from "@/pages/ad-accounts";
import AccountSetup from "@/pages/account-setup";
import Creatives from "@/pages/creatives";
import TestCreativeAnalysis from "@/pages/test-creative-analysis";
import ImageVisualTheme from "@/pages/insights/image/visual-theme-enhanced";
import CoreMessage from "@/pages/insights/image/core-message-enhanced";
import KeyVisualElements from "@/pages/insights/image/key-elements-enhanced";
import ContentStructure from "@/pages/insights/image/content-structure-enhanced";
import PrimaryTargetAudience from "@/pages/insights/image/target-audience-enhanced";
import VideoInsights from "@/pages/insights/video";
import Fatigue from "@/pages/fatigue";
import Fixer from "@/pages/fixer";
import StaticCreatives from "@/pages/creatives/static";
import VideoCreatives from "@/pages/creatives/video";
import { Copilot } from "@/pages/Copilot";

import NotFound from "@/pages/not-found";
import PrivacyPolicy from "@/pages/privacy-policy";
import TermsOfService from "@/pages/terms-of-service";

function Router() {
  const { isAuthenticated, isLoading } = useAuth();

  return (
    <AppLayout>
      <Switch>
        {isLoading || !isAuthenticated ? (
          <>
            <Route path="/" component={Landing} />
            <Route path="/privacy-policy" component={PrivacyPolicy} />
            <Route path="/terms-of-service" component={TermsOfService} />
          </>
        ) : (
          <>
            <Route path="/" component={Dashboard} />
            <Route path="/meta-oauth" component={MetaOAuth} />
            <Route path="/ad-accounts" component={AdAccounts} />
            <Route path="/account-setup" component={AccountSetup} />
            <Route path="/creatives" component={Creatives} />
            <Route path="/test-creative-analysis" component={TestCreativeAnalysis} />
            <Route path="/fatigue" component={Fatigue} />
            <Route path="/fixer" component={Fixer} />
            <Route path="/insights/image/visual-theme" component={ImageVisualTheme} />
            <Route path="/insights/image/core-message" component={CoreMessage} />
            <Route path="/insights/image/key-elements" component={KeyVisualElements} />
            <Route path="/insights/image/content-structure" component={ContentStructure} />
            <Route path="/insights/image/target-audience" component={PrimaryTargetAudience} />
            <Route path="/insights/video" component={VideoInsights} />
            <Route path="/creatives/static" component={StaticCreatives} />
            <Route path="/creatives/video" component={VideoCreatives} />
            <Route path="/copilot" component={Copilot} />
            <Route path="/privacy-policy" component={PrivacyPolicy} />
            <Route path="/terms-of-service" component={TermsOfService} />
          </>
        )}
        <Route component={NotFound} />
      </Switch>
    </AppLayout>
  );
}

function App() {
  return (
    <ErrorBoundary>
      <QueryClientProvider client={queryClient}>
        <AdAccountProvider>
          <TooltipProvider>
            <Toaster />
            <Router />
          </TooltipProvider>
        </AdAccountProvider>
      </QueryClientProvider>
    </ErrorBoundary>
  );
}

export default App;
