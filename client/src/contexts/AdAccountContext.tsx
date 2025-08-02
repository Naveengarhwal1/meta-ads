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
  const { data: adAccounts = [], isLoading } = useQuery<AdAccount[]>({
    queryKey: ['/api/meta/ad-accounts'],
    enabled: isAuthenticated,
  });

  // Restore selection from localStorage on initial load
  useEffect(() => {
    if (adAccounts.length > 0 && !selectedAdAccount) {
      const savedId = localStorage.getItem('selectedAdAccountId');
      if (savedId) {
        const savedAccount = adAccounts.find(acc => acc.id === savedId);
        if (savedAccount) {
          setSelectedAdAccount(savedAccount);
        }
      }
    }
  }, [adAccounts]);

  // Persist selection in localStorage when it changes
  useEffect(() => {
    if (selectedAdAccount) {
      localStorage.setItem('selectedAdAccountId', selectedAdAccount.id);
    } else {
      localStorage.removeItem('selectedAdAccountId');
    }
  }, [selectedAdAccount]);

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