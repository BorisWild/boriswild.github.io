# BorisWild Tools

Static GitHub Pages tools:

- `index.html`: tool menu.
- `rsa.html`: original RSA tool (cryptographic code and public key preserved).
- `client-info.html`: public IP observations (IPv4/IPv6 when returned), IP geolocation/network metadata, local browser diagnostics.

Client Info uses HTTPS calls to ifconfig.co/json and Cloudflare Trace; external services see ordinary request IP and headers. No analytics, persistent storage, GPS permission or transmission of the locally assembled report. IP metadata is approximate and may describe VPN/NAT/proxy egress. API failures and missing browser fields are shown rather than guessed. Both endpoints may select either address family; missing IPv6 or IPv4 is not a connectivity test. No VPN detection or DNS leak test is implemented.

Manual smoke test: serve via HTTPS (or localhost), open menu, follow both links, check RSA public key and short-message round trip with a temporary generated key pair, check IP data/refresh/copy, then block each API and verify the remaining results remain usable. Test IPv4-only and dual-stack networks plus mobile and desktop browsers.
