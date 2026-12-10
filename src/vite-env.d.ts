/// <reference types="vite/client" />

/** Short git commit of the build ("+local" if built with uncommitted changes), or "dev". */
declare const __APP_VERSION__: string;
/** ISO time the app was built. */
declare const __BUILD_TIME__: string;

interface ImportMetaEnv {
  readonly VITE_FIREBASE_API_KEY?: string;
  readonly VITE_FIREBASE_AUTH_DOMAIN?: string;
  readonly VITE_FIREBASE_PROJECT_ID?: string;
  readonly VITE_FIREBASE_STORAGE_BUCKET?: string;
  readonly VITE_FIREBASE_MESSAGING_SENDER_ID?: string;
  readonly VITE_FIREBASE_APP_ID?: string;
  readonly VITE_CLOUDINARY_CLOUD_NAME?: string;
  readonly VITE_CLOUDINARY_UPLOAD_PRESET?: string;
  readonly VITE_MAX_UPLOAD_MB?: string;
  readonly VITE_STREAM_QUALITY?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
