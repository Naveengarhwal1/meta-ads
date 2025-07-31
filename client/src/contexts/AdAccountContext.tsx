import { createContext, useContext, useState, useEffect, ReactNode } from "react";
import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/hooks/useAuth";

interface AdAccount {
  id: string;
  name: string;
  accountId: string;
  businessAccountId: string;
}

interface AdAccountContextType {
  selectedAdAccount: AdAccount | null;
  setSelectedAdAccount: (account: AdAccount | null) => void;
  adAccounts: AdAccount[];
  isLoading: boolean;
}

const AdAccountContext = createContext<AdAccountContextType | undefined>(undefined);

export function AdAccountProvider({ children }: { children: ReactNode }) {
  const { isAuthenticated } = useAuth();
  const [selectedAdAccount, setSelectedAdAccount] = useState<AdAccount | null>(null);

  // Fetch ad accounts
  const { data: adAccounts = [], isLoading } = useQuery({
    queryKey: ['/api/meta/ad-accounts'],
    enabled: isAuthenticated,
  });

  // Auto-select first account if none selected
  useEffect(() => {
    if (adAccounts.length > 0 && !selectedAdAccount) {
      setSelectedAdAccount(adAccounts[0]);
    }
  }, [adAccounts, selectedAdAccount]);

  // Persist selection in localStorage
  useEffect(() => {
    if (selectedAdAccount) {
      localStorage.setItem('selectedAdAccountId', selectedAdAccount.id);
    }
  }, [selectedAdAccount]);

  // Restore selection from localStorage
  useEffect(() => {
    const savedId = localStorage.getItem('selectedAdAccountId');
    if (savedId && adAccounts.length > 0) {
      const savedAccount = adAccounts.find(acc => acc.id === savedId);
      if (savedAccount) {
        setSelectedAdAccount(savedAccount);
      }
    }
  }, [adAccounts]);

  return (
    <AdAccountContext.Provider
      value={{
        selectedAdAccount,
        setSelectedAdAccount,
        adAccounts,
        isLoading,
      }}
    >
      {children}
    </AdAccountContext.Provider>
  );
}

export function useAdAccount() {
  const context = useContext(AdAccountContext);
  if (context === undefined) {
    throw new Error("useAdAccount must be used within an AdAccountProvider");
  }
  return context;
}