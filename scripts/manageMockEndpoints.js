#!/usr/bin/env node

const fs = require('fs');
const path = require('path');

const CONFIG_FILE = path.join(__dirname, '..', 'mockEndpoints.json');

// Colors for console output
const colors = {
  reset: '\x1b[0m',
  bright: '\x1b[1m',
  red: '\x1b[31m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  magenta: '\x1b[35m',
  cyan: '\x1b[36m'
};

const log = (message, color = 'reset') => {
  console.log(`${colors[color]}${message}${colors.reset}`);
};

const loadConfig = () => {
  try {
    const data = fs.readFileSync(CONFIG_FILE, 'utf8');
    return JSON.parse(data);
  } catch (error) {
    log('Error loading mock configuration:', 'red');
    log(error.message, 'red');
    process.exit(1);
  }
};

const saveConfig = (config) => {
  try {
    fs.writeFileSync(CONFIG_FILE, JSON.stringify(config, null, 2));
    log('Configuration saved successfully!', 'green');
  } catch (error) {
    log('Error saving configuration:', 'red');
    log(error.message, 'red');
  }
};

const listEndpoints = () => {
  const config = loadConfig();
  log('\n📋 Configured Endpoints:', 'bright');
  log('='.repeat(50), 'cyan');
  
  config.endpoints.forEach((endpoint, index) => {
    log(`\n${index + 1}. ${endpoint.method} ${endpoint.path}`, 'yellow');
    log(`   Description: ${endpoint.description}`, 'cyan');
    
    if (endpoint.validation.requiredFields) {
      log(`   Required Fields: ${endpoint.validation.requiredFields.join(', ')}`, 'blue');
    }
    if (endpoint.validation.requiredParams) {
      log(`   Required Params: ${endpoint.validation.requiredParams.join(', ')}`, 'blue');
    }
  });
  
  log('\n' + '='.repeat(50), 'cyan');
};

const addEndpoint = () => {
  const config = loadConfig();
  
  log('\n➕ Adding New Endpoint', 'bright');
  log('='.repeat(30), 'cyan');
  
  // This is a simplified version - in a real implementation, you might want to use a library like inquirer
  log('Please manually add the endpoint to mockEndpoints.json', 'yellow');
  log('Use the examples in README.md as a reference', 'cyan');
  
  log('\nTemplate:', 'bright');
  log(JSON.stringify({
    path: "/api/your-endpoint",
    method: "POST",
    description: "Your endpoint description",
    validation: {
      requiredFields: ["field1", "field2"],
      validRequests: [
        {
          field1: "value1",
          field2: "value2"
        }
      ]
    },
    responses: {
      success: {
        code: 1,
        message: "SUCCESS",
        data: {}
      },
      error: {
        code: 0,
        message: "Missing required fields",
        error: "field1 and field2 are required"
      },
      invalidData: {
        code: 0,
        message: "Invalid request data",
        error: "Request does not match expected format"
      }
    }
  }, null, 2), 'green');
};

const validateConfig = () => {
  const config = loadConfig();
  let isValid = true;
  const errors = [];
  
  log('\n🔍 Validating Configuration', 'bright');
  log('='.repeat(30), 'cyan');
  
  // Check server config
  if (!config.serverConfig) {
    errors.push('Missing serverConfig section');
    isValid = false;
  }
  
  // Check endpoints
  if (!config.endpoints || !Array.isArray(config.endpoints)) {
    errors.push('Missing or invalid endpoints array');
    isValid = false;
  }
  
  // Validate each endpoint
  config.endpoints.forEach((endpoint, index) => {
    const endpointNum = index + 1;
    
    if (!endpoint.path) {
      errors.push(`Endpoint ${endpointNum}: Missing path`);
      isValid = false;
    }
    
    if (!endpoint.method) {
      errors.push(`Endpoint ${endpointNum}: Missing method`);
      isValid = false;
    }
    
    if (!endpoint.description) {
      errors.push(`Endpoint ${endpointNum}: Missing description`);
      isValid = false;
    }
    
    if (!endpoint.validation) {
      errors.push(`Endpoint ${endpointNum}: Missing validation`);
      isValid = false;
    }
    
    if (!endpoint.responses) {
      errors.push(`Endpoint ${endpointNum}: Missing responses`);
      isValid = false;
    }
    
    // if (!endpoint.responses.success) {
    //   errors.push(`Endpoint ${endpointNum}: Missing success response`);
    //   isValid = false;
    // }
  });
  
  if (isValid) {
    log('✅ Configuration is valid!', 'green');
  } else {
    log('❌ Configuration has errors:', 'red');
    errors.forEach(error => log(`   - ${error}`, 'red'));
  }
  
  return isValid;
};

const showHelp = () => {
  log('\n🛠️  Mock Endpoints Manager', 'bright');
  log('='.repeat(30), 'cyan');
  log('\nUsage: node scripts/manageMockEndpoints.js <command>', 'yellow');
  log('\nCommands:', 'bright');
  log('  list     - List all configured endpoints', 'cyan');
  log('  add      - Show template for adding new endpoint', 'cyan');
  log('  validate - Validate the configuration file', 'cyan');
  log('  help     - Show this help message', 'cyan');
  log('\nExamples:', 'bright');
  log('  node scripts/manageMockEndpoints.js list', 'green');
  log('  node scripts/manageMockEndpoints.js validate', 'green');
};

const main = () => {
  const command = process.argv[2] || 'help';
  
  switch (command) {
    case 'list':
      listEndpoints();
      break;
    case 'add':
      addEndpoint();
      break;
    case 'validate':
      validateConfig();
      break;
    case 'help':
    default:
      showHelp();
      break;
  }
};

if (require.main === module) {
  main();
}

module.exports = {
  loadConfig,
  saveConfig,
  listEndpoints,
  validateConfig
}; 