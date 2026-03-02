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
      "steamId": "367520",
      "title": "Hollow Knight",
      "installerUrl": "",
      "instructions": "",
      "lastUpdated": "2026-01-30"
    },
    ...
  ]
}
```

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
    "steamId": "367520",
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
- `steamId` (string): Steam game ID
- `title` (string): Game title
- `installerUrl` (string): URL to the localization installer
- `instructions` (string): Installation instructions
- `lastUpdated` (string): Last update date (YYYY-MM-DD)

## Adding New Games

Edit the `data/games.json` file and add a new object with the required fields:

```json
{
  "id": 18,
  "steamId": "123456",
  "title": "New Game",
  "installerUrl": "https://example.com/installer.zip",
  "instructions": "1. Download the installer\n2. Extract to game directory\n3. Run the game",
  "lastUpdated": "2026-01-30"
}
```

