function waitForGoogleIdentity(timeoutMs = 10000) {
  return new Promise((resolve, reject) => {
    const startedAt = Date.now();

    const check = () => {
      if (window.google?.accounts?.oauth2) {
        resolve(window.google.accounts.oauth2);
        return;
      }

      if (Date.now() - startedAt > timeoutMs) {
        reject(new Error("Google Identity Services 載入逾時。"));
        return;
      }

      window.setTimeout(check, 100);
    };

    check();
  });
}

export class GoogleAuthService {
  constructor(config) {
    this.config = config;
    this.tokenClient = null;
    this.accessToken = "";
    this.isReady = false;
  }

  async initialize() {
    if (this.isReady) {
      return;
    }

    const oauth2 = await waitForGoogleIdentity();

    this.tokenClient = oauth2.initTokenClient({
      client_id: this.config.googleClientId,
      scope: this.config.scopes.join(" "),
      callback: () => {},
      error_callback: (error) => {
        throw new Error(error?.message || "Google 授權失敗。");
      },
    });

    this.isReady = true;
  }

  async signIn() {
    await this.initialize();
    return this.requestAccessToken({ prompt: "consent" });
  }

  async ensureAccessToken(interactive = false) {
    if (this.accessToken) {
      return this.accessToken;
    }

    if (!interactive) {
      return "";
    }

    const tokenResponse = await this.requestAccessToken({ prompt: "consent" });
    return tokenResponse.access_token;
  }

  async requestAccessToken({ prompt = "" } = {}) {
    await this.initialize();

    return new Promise((resolve, reject) => {
      this.tokenClient.callback = (response) => {
        if (response?.error) {
          reject(new Error(response.error));
          return;
        }

        this.accessToken = response.access_token;
        resolve(response);
      };

      try {
        this.tokenClient.requestAccessToken({ prompt });
      } catch (error) {
        reject(error);
      }
    });
  }

  isSignedIn() {
    return Boolean(this.accessToken);
  }

  getAccessToken() {
    return this.accessToken;
  }

  signOut() {
    if (!this.accessToken || !window.google?.accounts?.oauth2?.revoke) {
      this.accessToken = "";
      return;
    }

    window.google.accounts.oauth2.revoke(this.accessToken, () => {
      this.accessToken = "";
    });
  }
}