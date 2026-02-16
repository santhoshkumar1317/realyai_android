declare module 'react-native-play-install-referrer' {
  export interface ReferrerInfo {
    installReferrer: string;
    referrerClickTimestampSeconds: string;
    installBeginTimestampSeconds: string;
    referrerClickTimestampServerSeconds?: string;
    installBeginTimestampServerSeconds?: string;
    installVersion?: string;
    googlePlayInstant?: boolean;
  }

  export interface ReferrerError {
    responseCode: number;
    message: string;
  }

  export default class PlayInstallReferrer {
    static getInstallReferrerInfo(
      callback: (info: ReferrerInfo | null, error: ReferrerError | null) => void
    ): void;
  }
}
