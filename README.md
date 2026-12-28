# BorisWild Tools

Static GitHub Pages tools:

- `index.html`: tool menu.
- `rsa.html`: original RSA tool.
- `client-info.html`: local browser diagnostics and embedded responses from ifconfig.co/json and Cloudflare Trace.

External responses are displayed in sandboxed cross-origin iframes without scripts or same-origin privileges. No cross-origin fetch is attempted. If a provider disallows framing (CSP frame-ancestors or X-Frame-Options), use its direct link. The local report cannot read or copy external responses. Refresh reloads both frames and updates local browser values. Providers see ordinary request IP and headers; IP location is approximate and may describe VPN/NAT/proxy egress. No DNS leak or dual-stack connectivity test is implemented.

Manual smoke test: serve via HTTPS or localhost, open both tool links, verify the external frames or direct links, refresh and copy the local report. Test with and without VPN and with blocked framing. Verify the RSA tool remains unchanged.
