// Section 7 – Part 3
// GoogleLoginButton.jsx – renders the Google Sign-In button using @react-oauth/google.
//
// On success:
//   1. Receives a Google credential (ID token string).
//   2. POSTs it to our Flask backend: POST /api/auth/google_login
//   3. Backend verifies with Google, creates a user, returns { user, token }.
//   4. Calls AuthContext.login(user, token) to save the session.
//
// ─────────────────────────────────────────────────────────────────────────────
// [Antigravity prompt used to create this file]
//
//   In my React app:
//   - Add a GoogleLoginButton component that:
//     - Renders "Sign in with Google" using @react-oauth/google.
//     - On success, receives a googleCredential string.
//     - Calls POST /api/auth/google_login with that credential.
//     - On success, calls AuthContext.login(user, token).
//   Explain which files you changed and how to configure the client ID.
// ─────────────────────────────────────────────────────────────────────────────

import { GoogleLogin } from '@react-oauth/google';
import { useAuth } from '../auth/AuthContext';
import { getApiUrl } from '../utils/api';

function GoogleLoginButton() {
  const { login } = useAuth();

  // Called by @react-oauth/google when the user picks an account and consents.
  async function handleSuccess(credentialResponse) {
    const googleCredential = credentialResponse.credential;

    try {
      // Send the Google ID token to our Flask backend for verification.
      const res = await fetch(getApiUrl('/auth/google_login'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ google_credential: googleCredential }),
      });

      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        alert('Sign-in failed: ' + (err.error || res.status));
        return;
      }

      const { user, token } = await res.json();
      login(user, token);           // persist to AuthContext + localStorage
    } catch (networkErr) {
      alert('Sign-in error: could not reach backend. Is Flask running?');
    }
  }

  function handleError() {
    alert('Google Sign-In was cancelled or failed. Please try again.');
  }

  return (
    <GoogleLogin
      onSuccess={handleSuccess}
      onError={handleError}
      useOneTap={false}
    />
  );
}

export default GoogleLoginButton;
