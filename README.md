# Mock Server GUI

A dynamic mock server with a beautiful web interface for managing and testing API endpoints.

## Features

- 🚀 **Web-based GUI** for managing mock endpoints
- 📝 **Dynamic endpoint creation** with validation rules
- 🧪 **Request testing** directly from the interface
- ⚡ **Server control** - start/stop server from the UI
- 🔄 **Real-time status** monitoring
- 📱 **Responsive design** for all devices

## Quick Start

### 1. Install Dependencies
```bash
npm install
```

### 2. Start the Server
```bash
npm start
```

### 3. Open the Web Interface
Navigate to `http://localhost:3000` in your browser.

## Server Control

The application now includes a **Server Control Panel** in the header that allows you to:

- **Start Server**: Click the green "🚀 Start Server" button to start the mock server
- **Stop Server**: Click the red "⏹️ Stop Server" button to stop the server
- **Status Monitoring**: Real-time status indicator shows if the server is running
- **Server Info**: Displays port number and uptime when running

### Server Control Methods

#### Via Web Interface
- Use the server control panel in the header
- Status updates automatically every 5 seconds

#### Via Command Line
```bash
# Start server
npm run server:start

# Stop server  
npm run server:stop

# Check status
npm run server:status
```

## API Endpoints

### Server Control API
- `GET /api/server/status` - Get server status
- `POST /api/server/start` - Start server
- `POST /api/server/stop` - Stop server

### Mock Endpoints API
- `GET /api/endpoints` - Get all configured endpoints
- `POST /api/endpoints` - Add new endpoint

## Development

### Available Scripts
```bash
npm start              # Start the server
npm run dev            # Start in development mode
npm run dev:gui        # Start Vite dev server for frontend
npm run build          # Build the frontend
npm run server:start   # Start server via manager
npm run server:stop    # Stop server via manager
npm run server:status  # Check server status
```

## Project Structure

```
mock-server/
├── server.js                 # Main server file
├── scripts/
│   ├── serverManager.js      # Server process management
│   └── manageMockEndpoints.js # Endpoint management CLI
├── src/
│   ├── App.jsx              # Main React component
│   ├── components/
│   │   ├── ServerControl.jsx # Server control component
│   │   ├── EndpointCard.jsx  # Endpoint display component
│   │   ├── RequestTester.jsx # Request testing component
│   │   └── AddEndpoint.jsx   # Endpoint creation component
│   └── App.css              # Styles
└── mockEndpoints.json       # Endpoint configuration
```

## Usage

1. **Start the server** using the control panel or `npm start`
2. **Add endpoints** through the "Add Endpoint" tab
3. **Test endpoints** using the "Request Tester" tab
4. **Monitor server status** in the header control panel

The server control feature eliminates the need to manually start/stop the server via terminal commands, making the development workflow much more convenient! 