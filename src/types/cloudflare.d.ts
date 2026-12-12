declare namespace App {
  interface Locals {
    runtime: {
      env: {
        RECIPIENT_EMAIL?: string;
        RESEND_API_KEY?: string;
        ASSETS: {
          fetch: (request: Request | string) => Promise<Response>;
        };
      };
    };
  }
}

declare module 'cloudflare:workers' {
  export const env: {
    RECIPIENT_EMAIL?: string;
    RESEND_API_KEY?: string;
  };
}
