# Walaa Mock Server

A dynamic mock server for Walaa Mobile App API testing and development.

## 🚀 Quick Start

### Prerequisites
- Node.js >= 14.0.0
- npm

### Installation

1. **Clone the repository**
   ```bash
   git clone <your-repo-url>
   cd mock-server
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Start the server**
   ```bash
   npm start
   ```

The server will start on `http://localhost:3000` by default.

## 📖 Usage

### Available Scripts

- `npm start` - Start the production server
- `npm run dev` - Start the development server
- `npm run list` - List all available mock endpoints
- `npm run validate` - Validate mock endpoint configurations
- `npm run add` - Add a new mock endpoint
- `npm run help` - Show help for endpoint management

### Managing Mock Endpoints

The project includes a management script for handling mock endpoints:

```bash
# List all endpoints
npm run list

# Validate endpoint configurations
npm run validate

# Add a new endpoint
npm run add

# Get help
npm run help
```

## 🏗️ Project Structure

```
mock-server/
├── server.js                 # Main server file
├── mockEndpoints.json        # Mock endpoint configurations
├── package.json              # Project dependencies and scripts
├── scripts/
│   └── manageMockEndpoints.js # Endpoint management utility
└── README.md                 # This file
```

## 🔧 Configuration

### Environment Variables

- `PORT` - Server port (default: 3000)
- `NODE_ENV` - Environment mode (development/production)

### Mock Endpoints

Mock endpoints are configured in `mockEndpoints.json`. Each endpoint can define:
- HTTP method (GET, POST, PUT, DELETE)
- Response status codes
- Response headers
- Response body templates
- Dynamic response generation

## 🧪 Testing

Run the test suite:

```bash
npm test
```

## 📝 API Documentation

The mock server provides dynamic responses based on the configured endpoints. Each endpoint can return different responses based on:
- Request parameters
- Request body
- Query strings
- Headers

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add some amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🐛 Issues

If you encounter any issues, please report them in the [Issues](https://github.com/walaa/mock-server/issues) section.

## 📞 Support

For support and questions, please contact the Walaa Development Team.

---

**Note**: This is a mock server intended for development and testing purposes only. Do not use in production environments. 