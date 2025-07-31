import crypto from 'crypto';

interface MetaAuthState {
  userId: string;
  timestamp: number;
  nonce: string;
}

// In-memory store for auth states (in production, use Redis)
const authStates = new Map<string, MetaAuthState>();

const META_APP_ID = process.env.META_APP_ID || process.env.FACEBOOK_APP_ID;
const META_APP_SECRET = process.env.META_APP_SECRET || process.env.FACEBOOK_APP_SECRET;
const META_REDIRECT_URI = process.env.META_REDIRECT_URI || `https://${process.env.REPLIT_DOMAINS?.split(',')[0] || 'localhost:5000'}/api/meta/callback`;

export async function initializeMetaAuth(): Promise<void> {
  if (!META_APP_ID || !META_APP_SECRET) {
    console.warn("Meta App ID or Secret not configured. Meta OAuth will not be available.");
    return;
  }
  
  console.log("Meta OAuth initialized successfully");
}

export async function getMetaAuthUrl(userId: string): Promise<string> {
  if (!META_APP_ID) {
    throw new Error("Meta App ID not configured");
  }

  console.log("DEBUG: META_REDIRECT_URI =", META_REDIRECT_URI);
  console.log("DEBUG: REPLIT_DOMAINS =", process.env.REPLIT_DOMAINS);

  const state = crypto.randomBytes(32).toString('hex');
  const nonce = crypto.randomBytes(16).toString('hex');
  
  // Store state for validation
  authStates.set(state, {
    userId,
    timestamp: Date.now(),
    nonce
  });

  // Clean up old states (older than 10 minutes)
  const tenMinutesAgo = Date.now() - 10 * 60 * 1000;
  for (const [key, value] of Array.from(authStates.entries())) {
    if (value.timestamp < tenMinutesAgo) {
      authStates.delete(key);
    }
  }

  const params = new URLSearchParams({
    client_id: META_APP_ID,
    redirect_uri: META_REDIRECT_URI,
    state: state,
    response_type: 'code',
    scope: 'ads_management,ads_read,business_management,pages_read_engagement',
    auth_type: 'rerequest'
  });

  const authUrl = `https://www.facebook.com/v21.0/dialog/oauth?${params.toString()}`;
  console.log("DEBUG: Generated OAuth URL =", authUrl);
  
  return authUrl;
}

export async function handleMetaCallback(code: string, state: string): Promise<{
  businessAccounts: any[];
  businessName: string;
}> {
  if (!META_APP_ID || !META_APP_SECRET) {
    throw new Error("Meta credentials not configured");
  }

  // Validate state
  const authState = authStates.get(state);
  if (!authState) {
    throw new Error("Invalid or expired state parameter");
  }

  const userId = authState.userId;
  authStates.delete(state); // Clean up used state

  try {
    // Exchange code for access token
    const tokenResponse = await fetch('https://graph.facebook.com/v21.0/oauth/access_token', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: new URLSearchParams({
        client_id: META_APP_ID,
        client_secret: META_APP_SECRET,
        redirect_uri: META_REDIRECT_URI,
        code: code,
      }),
    });

    if (!tokenResponse.ok) {
      const error = await tokenResponse.text();
      throw new Error(`Token exchange failed: ${error}`);
    }

    const tokenData = await tokenResponse.json();
    let accessToken = tokenData.access_token;

    // Exchange for long-lived token (extends from 1-2 hours to 60 days)
    try {
      const longLivedTokenResponse = await fetch(
        `https://graph.facebook.com/v21.0/oauth/access_token?` +
        `grant_type=fb_exchange_token&` +
        `client_id=${META_APP_ID}&` +
        `client_secret=${META_APP_SECRET}&` +
        `fb_exchange_token=${accessToken}`
      );

      if (longLivedTokenResponse.ok) {
        const longLivedData = await longLivedTokenResponse.json();
        accessToken = longLivedData.access_token;
        console.log('Successfully exchanged for long-lived token (60 days)');
      } else {
        console.warn('Long-lived token exchange failed, using short-lived token');
      }
    } catch (error) {
      console.warn('Long-lived token exchange error:', error);
      // Continue with short-lived token
    }

    // Get user's business accounts
    const businessResponse = await fetch(`https://graph.facebook.com/v21.0/me/businesses?access_token=${accessToken}&fields=id,name,verification_status,permitted_roles`);
    
    if (!businessResponse.ok) {
      const error = await businessResponse.text();
      throw new Error(`Failed to fetch businesses: ${error}`);
    }

    const businessData = await businessResponse.json();
    const businesses = businessData.data || [];

    if (businesses.length === 0) {
      throw new Error("No business accounts found. Please ensure you have a Meta Business account with appropriate permissions.");
    }

    // Store business accounts in our database
    const { storage } = await import("../storage");
    const businessAccounts = [];

    for (const business of businesses) {
      // Upsert business account (avoid duplicates)
      const businessAccount = await storage.upsertMetaBusinessAccount({
        userId,
        businessId: business.id,
        businessName: business.name,
        accessToken,
        refreshToken: tokenData.refresh_token,
        tokenExpiresAt: tokenData.expires_in ? new Date(Date.now() + tokenData.expires_in * 1000) : null,
      });

      businessAccounts.push(businessAccount);

      // Get all types of ad accounts for this business
      try {
        const adAccountsToStore = [];
        
        // Fetch owned ad accounts
        const ownedResponse = await fetch(`https://graph.facebook.com/v21.0/${business.id}/owned_ad_accounts?access_token=${accessToken}&fields=id,name,currency,timezone_name,account_status&limit=100`);
        if (ownedResponse.ok) {
          const ownedData = await ownedResponse.json();
          adAccountsToStore.push(...(ownedData.data || []));
        }
        
        // Fetch client ad accounts (accounts the business has been granted access to)
        const clientResponse = await fetch(`https://graph.facebook.com/v21.0/${business.id}/client_ad_accounts?access_token=${accessToken}&fields=id,name,currency,timezone_name,account_status&limit=100`);
        if (clientResponse.ok) {
          const clientData = await clientResponse.json();
          adAccountsToStore.push(...(clientData.data || []));
        }
        
        // Also fetch user's direct ad accounts
        const userAdAccountsResponse = await fetch(`https://graph.facebook.com/v21.0/me/adaccounts?access_token=${accessToken}&fields=id,name,currency,timezone_name,account_status&limit=100`);
        if (userAdAccountsResponse.ok) {
          const userAdAccountsData = await userAdAccountsResponse.json();
          adAccountsToStore.push(...(userAdAccountsData.data || []));
        }
        
        // Remove duplicates based on account ID
        const uniqueAccounts = Array.from(
          new Map(adAccountsToStore.map(acc => [acc.id, acc])).values()
        );
        
        console.log(`Found ${uniqueAccounts.length} unique ad accounts for business ${business.name}`);

        for (const adAccount of uniqueAccounts) {
          // Store all accounts regardless of status, but mark inactive ones
          await storage.upsertMetaAdAccount({
            businessAccountId: businessAccount.id,
            accountId: adAccount.id,
            accountName: adAccount.name,
            currency: adAccount.currency,
            timezone: adAccount.timezone_name,
            isActive: adAccount.account_status === 1 // Mark as active only if status is 1
          });
        }
      } catch (error) {
        console.error(`Error fetching ad accounts for business ${business.id}:`, error);
        // Continue with other businesses even if one fails
      }
    }

    return {
      businessAccounts,
      businessName: businesses[0].name
    };

  } catch (error) {
    console.error("Meta OAuth callback error:", error);
    throw error;
  }
}

export async function refreshMetaToken(businessAccountId: string): Promise<string> {
  if (!META_APP_ID || !META_APP_SECRET) {
    throw new Error("Meta credentials not configured");
  }

  const { storage } = await import("../storage");
  const businessAccount = await storage.getMetaBusinessAccount(businessAccountId);
  
  if (!businessAccount || !businessAccount.refreshToken) {
    throw new Error("Business account not found or no refresh token available");
  }

  try {
    const response = await fetch('https://graph.facebook.com/v21.0/oauth/access_token', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: new URLSearchParams({
        grant_type: 'refresh_token',
        client_id: META_APP_ID,
        client_secret: META_APP_SECRET,
        refresh_token: businessAccount.refreshToken,
      }),
    });

    if (!response.ok) {
      const error = await response.text();
      throw new Error(`Token refresh failed: ${error}`);
    }

    const tokenData = await response.json();
    
    // Update stored tokens
    await storage.updateMetaBusinessAccount(businessAccountId, {
      accessToken: tokenData.access_token,
      refreshToken: tokenData.refresh_token || businessAccount.refreshToken,
      tokenExpiresAt: tokenData.expires_in ? new Date(Date.now() + tokenData.expires_in * 1000) : null,
    });

    return tokenData.access_token;
  } catch (error) {
    console.error("Token refresh error:", error);
    throw error;
  }
}

export async function getValidAccessToken(businessAccountId: string): Promise<string> {
  const { storage } = await import("../storage");
  const businessAccount = await storage.getMetaBusinessAccount(businessAccountId);
  
  if (!businessAccount) {
    throw new Error("Business account not found");
  }

  // Check if token is still valid (refresh if expires within 1 hour)
  const oneHourFromNow = new Date(Date.now() + 60 * 60 * 1000);
  
  if (businessAccount.tokenExpiresAt && businessAccount.tokenExpiresAt <= oneHourFromNow) {
    console.log("Access token expiring soon, refreshing...");
    return await refreshMetaToken(businessAccountId);
  }

  return businessAccount.accessToken;
}
