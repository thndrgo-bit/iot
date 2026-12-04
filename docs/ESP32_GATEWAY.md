# ESP32 backpack → Explore: GPS gateway contract

Explore can read positions from the backpack instead of the phone's GPS
(Explore → *Position & source GPS* → **Sac à dos ESP32**, then enter the gateway address).

## What the gateway must expose

Default address: `ws://192.168.4.1:81/gps` (configurable in the UI or with `VITE_GATEWAY_URL`).

1. **WebSocket** at that URL, sending one JSON text frame per fix, **or**
2. **HTTP GET** at the same path over `http://` returning the latest fix (the app polls every 2 s if the WebSocket fails).

```json
{ "lat": 33.41193, "lon": 8.95495, "alt": 62.0, "acc": 4.5, "ts": 1733300000000, "fix": true, "heading": 214.0, "speed": 1.3 }
```

| Field | Required | Meaning |
|---|---|---|
| `lat`, `lon` | yes | WGS84 degrees |
| `fix` | yes | `false` while the module has no fix (the app shows "pas de fix GPS") |
| `ts` | recommended | Unix ms from GPS time; falls back to receive time |
| `acc` | recommended | Horizontal accuracy in metres (≈ HDOP × 5 if only HDOP is known) |
| `alt` | optional | Metres |
| `heading`, `speed` | optional | Course over ground (deg) and m/s. Only used for direction when speed > 0.7 m/s |

CORS: the HTTP endpoint must send `Access-Control-Allow-Origin: *`.

## microSD

- **Export**: Explore → History → **GPX** / **JSON** downloads a route to copy onto the card.
- **Import**: Explore → History → **Importer** reads GPX, the JSON export, or CSV
  (`lat,lon[,alt,accuracy,timestamp]`, one fix per line) written by the backpack.

## Still to build on the hardware side

- Firmware: read the GPS module (NMEA), serve the WebSocket/HTTP endpoint over the ESP32 access point, log fixes to microSD in the CSV format above.
- **HTTPS/mixed content**: a page served over `https://` cannot open `ws://` or `http://` to the gateway. Serve the app over plain HTTP on the local network for the backpack, or give the gateway TLS.
