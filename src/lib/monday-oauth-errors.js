const messages = {
  access_denied: "Monday access was declined. Approve access to connect your boards.",
  invalid_client: "Monday rejected the app credentials. Check that the saved client ID and client secret belong to the same active Monday app.",
  invalid_grant: "Monday rejected an expired or already-used authorization code. Start a fresh connection with Connect Monday.",
  invalid_scope: "Monday rejected the permissions. Enable the required board permissions in the Monday app before reconnecting.",
  invalid_request: "Monday rejected a required sign-in parameter. Check that its registered redirect URL exactly matches the URL shown here.",
  invalid_state: "This connection attempt is missing or no longer valid. Start again with Connect Monday.",
  expired_state: "This sign-in attempt expired after 10 minutes. Start a fresh connection with Connect Monday.",
  configuration_missing: "The Monday client ID or client secret is missing. Save both before connecting.",
  missing_code: "Monday returned without an authorization code. Start a fresh connection and approve access.",
  unexpected_issuer: "The authorization response was not issued by the expected Monday sign-in service.",
  token_exchange_failed: "Monday could not complete the access-token exchange. Start a fresh connection.",
  save_failed: "Monday approved access, but the app could not save the connection. Start a fresh connection.",
  in_progress: "This connection is already being completed. Return to the original Integrations tab once Monday finishes.",
  authorization_failed: "Monday did not approve the connection. Check the app's installation and permissions in Monday.",
};

export function mondayOAuthMessage(code) {
  return messages[code] || messages.authorization_failed;
}

export function mondayOAuthError(code) {
  return Object.assign(new Error(mondayOAuthMessage(code)), { oauthCode: code });
}

export function safeMondayErrorCode(code, fallback = "token_exchange_failed") {
  return Object.hasOwn(messages, code) ? code : fallback;
}