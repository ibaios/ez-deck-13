# Game Localizations REST API

A REST API that serves information about amateur game localizations from JSON files.

## Features

- Read game localization data from JSON files
- Get list of all available games
- Get specific game information by filename or ID
- CORS enabled for frontend integration

## API Endpoints

### Get API Info
```
GET /
```
Returns information about available endpoints.

### Get All Available Files
```
GET /api/files
```
Returns a list of all JSON files in the data directory.

**Response:**
```json
{
  "success": true,
  "files": ["games.json"]
}
```

### Get All Games
```
GET /api/data/games
```
Returns all games with localization information.

**Response:**
```json
{
  "success": true,
  "data": [
    {
      "id": 1,
      "storeIds": { "steam": "367520", "gog": "1308320804" },
      "title": "Hollow Knight",
      "installerUrl": "",
      "instructions": "",
      "lastUpdated": "2026-01-30"
    },
    ...
  ]
}
```

### Find a Game by Store ID
```
GET /api/data/games?store=gog&storeId=1308320804
GET /api/data/games?steamId=367520        (same as store=steam&storeId=367520)
```
Returns a single game (an object, not a list), or 404. `?store=gog` without `storeId` returns only the games sold on that store. The same parameters work on `/api/hub/:hubname`.

### Get Specific Game by ID
```
GET /api/data/games/:id
```
Returns a specific game by its ID.

**Example:**
```
GET /api/data/games/1
```

**Response:**
```json
{
  "success": true,
  "data": {
    "id": 1,
    "storeIds": { "steam": "367520", "gog": "1308320804" },
    "title": "Hollow Knight",
    "installerUrl": "",
    "instructions": "",
    "lastUpdated": "2026-01-30"
  }
}
```

## Data Structure

The `data/games.json` file contains an array of game objects with the following structure:

- `id` (number): Unique identifier
- `storeIds` (object): the game's identifier in each store that sells it. Keys: `steam` (App ID), `gog` (product ID), `epic` (app name, as Legendary/Heroic call it: the `appId` in the game's catalog `releaseInfo`, e.g. `Salt` for Celeste), `itchio` (game ID from the page's `itch:path` meta). Stores that don't sell the game are left out.
- `steamId` (string, deprecated): not stored; the API copies it from `storeIds.steam` for older plugin versions. Old entries with only `steamId` are served with it as `storeIds.steam`.
- `title` (string): Game title
- `installerUrl` (string): URL to the localization installer
- `instructions` (string): Installation instructions
- `lastUpdated` (string): Last update date (YYYY-MM-DD)

## Adding New Games

Edit the `data/games.json` file and add a new object with the required fields:

```json
{
  "id": 18,
  "storeIds": { "steam": "123456" },
  "title": "New Game",
  "installerUrl": "https://example.com/installer.zip",
  "instructions": "1. Download the installer\n2. Extract to game directory\n3. Run the game",
  "lastUpdated": "2026-01-30"
}
```

