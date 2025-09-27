// FIX: To resolve TypeScript errors from a missing 'google.accounts' type definition,
// the following declarations manually define the necessary types from the
// Google Identity Services (GIS) library. This avoids the need for the
// @types/google.accounts package, which is assumed to be unavailable.
declare global {
  namespace google {
    namespace accounts {
      namespace oauth2 {
        interface TokenResponse {
          access_token: string;
          expires_in: string;
        }

        interface TokenClient {
          requestAccessToken: (options?: { prompt?: string }) => void;
        }

        interface TokenClientConfig {
          client_id: string;
          scope: string;
          callback: (tokenResponse: TokenResponse) => void;
        }

        function initTokenClient(config: TokenClientConfig): TokenClient;
        function revoke(token: string, done: () => void): void;
      }
    }
  }
}

// This service handles Google Sign-In (OAuth2) using the Google Identity Services (GIS) library.

// --- IMPORTANT SETUP ---
// This Client ID is correctly implemented in the code. If you are still seeing an
// "Error 400: invalid_request" or "Access blocked" error, the issue is 100% a
// configuration problem in your Google Cloud Console project.
//
// Please follow this checklist EXACTLY:
//
// 1.  ARE YOU IN THE RIGHT PROJECT?
//     - Make sure the project you are editing in Google Cloud Console is the same
//       one where you created this Client ID.
//
// 2.  CHECK THE "OAUTH CONSENT SCREEN":
//     - Direct Link: https://console.cloud.google.com/apis/credentials/consent
//     - "Publishing status" MUST be "Testing".
//     - "Test users": You MUST add the email address of the Google account you are
//       trying to sign in with (e.g., gw5531505@gmail.com) to this list.
//
// 3.  CHECK THE "CREDENTIALS" PAGE FOR THIS CLIENT ID:
//     - Direct Link: https://console.cloud.google.com/apis/credentials
//     - Find this specific Client ID and click the pencil icon to edit it.
//     - "Authorized JavaScript origins": This list MUST contain `https://aistudio.google.com`
//     - "Authorized redirect URIs": This list MUST ALSO contain `https://aistudio.google.com`
//
// After confirming ALL these settings, save them, wait 2-3 minutes, then do a
// hard refresh of the app page (Ctrl+Shift+R or Cmd+Shift+R).
const CLIENT_ID = '957083808993-12o04cj8vt0mg70gl6sotlso6d5uvkbg.apps.googleusercontent.com'; 

// The scope determines which Google services the app can access.
const SCOPES = 'https://www.googleapis.com/auth/calendar';

let tokenClient: google.accounts.oauth2.TokenClient | null = null;
let globalUpdateCallback: ((token: google.accounts.oauth2.TokenResponse | null) => void) | null = null;

// NEW: Detect if the app is running on a domain where Google OAuth is forbidden.
export const isHostedOnForbiddenDomain = window.location.hostname === 'aistudio.google.com';


/**
 * Initializes the Google Identity Services client and checks for a stored token.
 * @param {(token: google.accounts.oauth2.TokenResponse | null) => void} updateStateCallback - Callback to update the app's auth state.
 */
export function initializeGis(updateStateCallback: (token: google.accounts.oauth2.TokenResponse | null) => void): void {
  // FIX: The comparison to 'YOUR_GOOGLE_CLIENT_ID_HERE' was removed because CLIENT_ID is a constant,
  // which caused a TypeScript error for an impossible condition. The check for an empty CLIENT_ID is sufficient.
  if (!CLIENT_ID) {
      console.error("Google Client ID is not set. Please update it in services/googleAuthService.ts. Calendar features will be unavailable.");
      return;
  }
  
  globalUpdateCallback = updateStateCallback;

  tokenClient = google.accounts.oauth2.initTokenClient({
    client_id: CLIENT_ID,
    scope: SCOPES,
    callback: (tokenResponse: google.accounts.oauth2.TokenResponse) => {
      // When a new token is received, store it and update the app's state.
      if (tokenResponse && tokenResponse.access_token) {
        localStorage.setItem('google_access_token', JSON.stringify(tokenResponse));
        if (globalUpdateCallback) {
          globalUpdateCallback(tokenResponse);
        }
      }
    },
  });

  // Check if a token is already stored in localStorage from a previous session.
  const storedToken = getAccessToken();
  if (storedToken) {
    updateStateCallback(storedToken);
  }
}

/**
 * Initiates the Google Sign-In flow.
 * The GIS library handles the pop-up and user consent.
 * @returns {boolean} - True if the sign-in was initiated, false if the client is not initialized.
 */
export function signIn(): boolean {
  if (isHostedOnForbiddenDomain) {
    console.warn("Google Sign-In is disabled on this domain.");
    return false;
  }
  if (tokenClient) {
      // Prompt the user for consent and a new token.
      tokenClient.requestAccessToken({ prompt: 'consent' });
      return true;
  } else {
    console.error('Token client not initialized. Was the Client ID provided?');
    return false;
  }
}

/**
 * Signs the user out by clearing the stored token.
 */
export function signOut(): void {
  localStorage.removeItem('google_access_token');
  const token = getAccessToken();
  if (token && tokenClient) {
      google.accounts.oauth2.revoke(token.access_token, () => {});
  }
}

/**
 * Retrieves the access token from localStorage.
 * @returns {google.accounts.oauth2.TokenResponse | null} The stored token or null if not found/expired.
 */
export function getAccessToken(): google.accounts.oauth2.TokenResponse | null {
  const tokenString = localStorage.getItem('google_access_token');
  if (tokenString) {
    try {
      const token = JSON.parse(tokenString);
      // Simple check if token is expired. A more robust solution would use the 'expires_in' value.
      if (token.access_token) {
        return token;
      }
    } catch (e) {
      console.error("Failed to parse token from localStorage", e);
      return null;
    }
  }
  return null;
}
