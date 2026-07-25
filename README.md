# A.P YOGA Space

## Development requirements

Node.js 20 or later is required. The development baseline is Node 20 LTS, with
Vite 6.3.5 (which supports Node 20) and Wrangler 4.38.0 (which supports Node
18 or later) pinned in `package.json`.

After provisioning the new `ap-yoga-space` D1 database, replace the placeholder
`database_id` in `wrangler.toml` with the UUID returned by `wrangler d1 create
ap-yoga-space`. The contract smoke check accepts that real UUID.
