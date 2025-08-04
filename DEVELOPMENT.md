# Development Guide

## 🛠️ Development Setup

### Prerequisites
- Node.js >= 14.0.0
- npm

### Quick Start

1. **Install dependencies**
   ```bash
   npm install
   ```

2. **Start the Express server**
   ```bash
   npm run dev
   ```

3. **In a new terminal, start the React development server**
   ```bash
   npm run dev:gui
   ```

4. **Access the development GUI**
   - React dev server: `http://localhost:5173`
   - Express API: `http://localhost:3000`

## 🏗️ Project Structure

```
src/
├── components/          # React components
│   ├── EndpointCard.jsx # Individual endpoint display
│   └── RequestTester.jsx # Request testing interface
├── App.jsx              # Main React app component
├── main.jsx             # React entry point
├── index.css            # Global styles
└── App.css              # App-specific styles
```

## 🔧 Development Workflow

### Making Changes to the GUI

1. **Edit React components** in the `src/` directory
2. **Save changes** - Vite will hot-reload automatically
3. **Test changes** in the browser at `http://localhost:5173`

### Building for Production

1. **Build the React app**
   ```bash
   npm run build
   ```

2. **Start the production server**
   ```bash
   npm start
   ```

3. **Access the production GUI** at `http://localhost:3000`

## 🎨 Styling

- **Global styles**: `src/index.css`
- **App-specific styles**: `src/App.css`
- **Component styles**: Inline styles or CSS classes

### CSS Classes

- `.container` - Main container
- `.header` - Page header with gradient background
- `.endpoint-card` - Individual endpoint cards
- `.method-badge` - HTTP method badges
- `.response-viewer` - Response display area
- `.test-button` - Action buttons

## 🔌 API Integration

### Endpoints

- `GET /api/endpoints` - Get all configured endpoints
- All mock endpoints from `mockEndpoints.json`

### Making API Calls

```javascript
// Fetch endpoints
const response = await fetch('/api/endpoints')
const data = await response.json()

// Test an endpoint
const testResponse = await fetch('/endpoint/path', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(requestData)
})
```

## 🧪 Testing

### Manual Testing
1. Start both servers (`npm run dev` + `npm run dev:gui`)
2. Open `http://localhost:5173`
3. Test endpoint functionality
4. Verify responses match expected format

### API Testing
```bash
# Test endpoint API
curl http://localhost:3000/api/endpoints

# Test mock endpoint
curl -X POST http://localhost:3000/Motor/Quote/V1/GetOwnerDetails/GenerateOtp \
  -H "Content-Type: application/json" \
  -d '{"ownerId": "1004444723", "ownerDobH": "10-1401", "mobileNumber": "0547285574"}'
```

## 🚀 Deployment

### Production Build
```bash
npm run build
npm start
```

### Development Build
```bash
npm run dev:gui  # React dev server
npm run dev      # Express server
```

## 📝 Adding New Features

### New Components
1. Create component file in `src/components/`
2. Import and use in `App.jsx`
3. Add any necessary styles

### New API Endpoints
1. Add to `server.js`
2. Update React components to use new endpoints
3. Test thoroughly

## 🐛 Troubleshooting

### Common Issues

**React dev server not connecting to Express API**
- Check that Express server is running on port 3000
- Verify Vite proxy configuration in `vite.config.js`

**Build errors**
- Clear `node_modules` and reinstall: `rm -rf node_modules && npm install`
- Check for syntax errors in React components

**API errors**
- Check Express server logs
- Verify endpoint configuration in `mockEndpoints.json`

### Debug Mode
```bash
# Start with debug logging
DEBUG=* npm run dev
``` 