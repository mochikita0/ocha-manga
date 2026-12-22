// Google Tag Manager (container ID: GTM-KRJRRK57; GA4 measurement ID: G-4L9JMPPCV1)
const GOOGLE_TAG = `<script async src="https://www.googletagmanager.com/gtm.js?id=GTM-KRJRRK57"></script><script>window.dataLayer = window.dataLayer || [];function gtag(){dataLayer.push(arguments);}gtag('js', new Date());</script>`;

// Cloudflare Web Analytics
const CLOUDFLARE_WEB_ANALYTICS = `<!-- Cloudflare Web Analytics --><script type='module' src='https://static.cloudflareinsights.com/beacon.min.js' data-cf-beacon='{"token": "0c9f0d30d24c4adbb5b9aa4e97aecc67"}'></script><!-- End Cloudflare Web Analytics -->`;

const SECURITY_HEADERS = {
  "Content-Security-Policy": [
    "default-src 'self'",
    "script-src 'self' 'unsafe-inline' https://www.googletagmanager.com https://tagmanager.google.com https://static.cloudflareinsights.com",
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com https://www.googletagmanager.com https://tagmanager.google.com",
    "img-src 'self' data: https:",
    "font-src 'self' data: https://fonts.gstatic.com",
    "connect-src 'self' https://www.google-analytics.com https://*.google-analytics.com https://*.analytics.google.com https://www.googletagmanager.com https://www.google.com https://cloudflareinsights.com https://static.cloudflareinsights.com",
    "frame-src https://www.googletagmanager.com",
    "frame-ancestors 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "object-src 'none'",
    "upgrade-insecure-requests",
  ].join("; "),
  "Strict-Transport-Security": "max-age=31536000; includeSubDomains",
  "X-Content-Type-Options": "nosniff",
  "X-Frame-Options": "DENY",
  "Referrer-Policy": "strict-origin-when-cross-origin",
  "Permissions-Policy": "camera=(), microphone=(), geolocation=(), payment=(), usb=()",
  "Cross-Origin-Opener-Policy": "same-origin",
  "Cross-Origin-Resource-Policy": "same-origin",
};

function withSecurityHeaders(response) {
  const secured = new Response(response.body, response);
  for (const [name, value] of Object.entries(SECURITY_HEADERS)) {
    secured.headers.set(name, value);
  }
  return secured;
}

export default {
  async fetch(request, env) {
    const response = await env.ASSETS.fetch(request);
    const contentType = response.headers.get("content-type") || "";
    if (!contentType.includes("text/html")) {
      return withSecurityHeaders(response);
    }
    const transformed = new HTMLRewriter()
      .on("head", {
        element(element) {
          element.append(GOOGLE_TAG, { html: true });
        },
      })
      .on("body", {
        element(element) {
          element.append(CLOUDFLARE_WEB_ANALYTICS, { html: true });
        },
      })
      .transform(response);
    return withSecurityHeaders(transformed);
  },
};
