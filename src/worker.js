// Google Analytics (measurement ID: G-4L9JMPPCV1)
const GOOGLE_TAG = `<script async src="https://www.googletagmanager.com/gtm.js?id=GTM-T258RM62"></script><script>window.dataLayer = window.dataLayer || [];function gtag(){dataLayer.push(arguments);}gtag('js', new Date());</script>`;

export default {
  async fetch(request, env) {
    const response = await env.ASSETS.fetch(request);
    const contentType = response.headers.get("content-type") || "";
    if (!contentType.includes("text/html")) {
      return response;
    }
    return new HTMLRewriter()
      .on("head", {
        element(element) {
          element.append(GOOGLE_TAG, { html: true });
        },
      })
      .transform(response);
  },
};
