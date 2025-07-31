import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { useAuth } from "@/hooks/useAuth";
import { AppLayout } from "@/components/layout/app-layout";
import Landing from "@/pages/landing";
import Dashboard from "@/pages/dashboard";
import MetaOAuth from "@/pages/meta-oauth";
import AdAccounts from "@/pages/ad-accounts";
import AccountSetup from "@/pages/account-setup";
import Creatives from "@/pages/creatives";
import TestCreativeAnalysis from "@/pages/test-creative-analysis";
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
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <Router />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
