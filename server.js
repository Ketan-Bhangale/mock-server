const express = require('express');
const bodyParser = require('body-parser');
const cors = require('cors');
const fs = require('fs');
const path = require('path');

// Load mock endpoints configuration
const loadMockConfig = () => {
  try {
    const configPath = path.join(__dirname, 'mockEndpoints.json');
    const configData = fs.readFileSync(configPath, 'utf8');
    return JSON.parse(configData);
  } catch (error) {
    console.error('Error loading mock configuration:', error);
    process.exit(1);
  }
};

const mockConfig = loadMockConfig();
const app = express();
const PORT = mockConfig.serverConfig.port || 3000;

// Enable CORS for all routes
app.use(cors(mockConfig.serverConfig.cors));

app.use(bodyParser.json());

// Add request logging middleware
app.use((req, res, next) => {
  console.log(`${new Date().toISOString()} - ${req.method} ${req.path}`);
  console.log('Request Headers:', req.headers);
  console.log('Request Body:', req.body);
  next();
});



// Helper function to validate required fields
const validateRequiredFields = (data, requiredFields) => {
  const missingFields = requiredFields.filter(field => !data[field]);
  return {
    isValid: missingFields.length === 0,
    missingFields
  };
};

// Helper function to get nested field value
const getNestedFieldValue = (obj, path) => {
  const keys = path.split('.');
  let value = obj;
  
  for (const key of keys) {
    if (key.includes('[') && key.includes(']')) {
      // Handle array access like policyRisk[0]
      const arrayKey = key.split('[')[0];
      const index = parseInt(key.split('[')[1].split(']')[0]);
      if (value[arrayKey] && Array.isArray(value[arrayKey]) && value[arrayKey][index] !== undefined) {
        value = value[arrayKey][index];
      } else {
        return undefined;
      }
    } else {
      if (value && typeof value === 'object' && key in value) {
        value = value[key];
      } else {
        return undefined;
      }
    }
  }
  
  return value;
};

// Helper function to evaluate complex conditions with array methods
const evaluateComplexCondition = (condition, requestData) => {
  try {
    // Create a safe evaluation context with the request data
    const context = {
      ...requestData,
      // Dynamic helper functions that work with any keys
      hasItem: (arrayPath, propertyName, propertyValue) => {
        const array = getNestedFieldValue(requestData, arrayPath);
        if (!array || !Array.isArray(array)) {
          return false;
        }
        return array.some(item => item[propertyName] === propertyValue);
      },
      getArrayLength: (arrayPath) => {
        const array = getNestedFieldValue(requestData, arrayPath);
        if (!array || !Array.isArray(array)) {
          return 0;
        }
        return array.length;
      },
      findItem: (arrayPath, propertyName, propertyValue) => {
        const array = getNestedFieldValue(requestData, arrayPath);
        if (!array || !Array.isArray(array)) {
          return null;
        }
        return array.find(item => item[propertyName] === propertyValue);
      },
      filterItems: (arrayPath, propertyName, propertyValue) => {
        const array = getNestedFieldValue(requestData, arrayPath);
        if (!array || !Array.isArray(array)) {
          return [];
        }
        return array.filter(item => item[propertyName] === propertyValue);
      },
      mapItems: (arrayPath, propertyName) => {
        const array = getNestedFieldValue(requestData, arrayPath);
        if (!array || !Array.isArray(array)) {
          return [];
        }
        return array.map(item => item[propertyName]);
      },
      everyItem: (arrayPath, propertyName, propertyValue) => {
        const array = getNestedFieldValue(requestData, arrayPath);
        if (!array || !Array.isArray(array)) {
          return false;
        }
        return array.every(item => item[propertyName] === propertyValue);
      }
    };
    
    // Replace complex patterns with dynamic helper function calls
    let evalCondition = condition;
    
    // Replace array.find(item => item.property === 'value') with findItem('arrayPath', 'property', 'value')
    evalCondition = evalCondition.replace(
      /([a-zA-Z_][a-zA-Z0-9_]*)(?:\[(\d+)\])?(?:\.([a-zA-Z_][a-zA-Z0-9_]*))*\.find\(([a-zA-Z_][a-zA-Z0-9_]*)\s*=>\s*\1\.([a-zA-Z_][a-zA-Z0-9_]*)\s*===\s*['"]([^'"]+)['"]\)/g,
      (match, arrayName, arrayIndex, nestedPath, itemVar, propertyName, propertyValue) => {
        const fullArrayPath = arrayIndex !== undefined ? `${arrayName}[${arrayIndex}]${nestedPath ? '.' + nestedPath : ''}` : `${arrayName}${nestedPath ? '.' + nestedPath : ''}`;
        return `findItem('${fullArrayPath}', '${propertyName}', '${propertyValue}')`;
      }
    );
    
    // Replace array.some(item => item.property === 'value') with hasItem('arrayPath', 'property', 'value')
    evalCondition = evalCondition.replace(
      /([a-zA-Z_][a-zA-Z0-9_]*)(?:\[(\d+)\])?(?:\.([a-zA-Z_][a-zA-Z0-9_]*))*\.some\(([a-zA-Z_][a-zA-Z0-9_]*)\s*=>\s*\1\.([a-zA-Z_][a-zA-Z0-9_]*)\s*===\s*['"]([^'"]+)['"]\)/g,
      (match, arrayName, arrayIndex, nestedPath, itemVar, propertyName, propertyValue) => {
        const fullArrayPath = arrayIndex !== undefined ? `${arrayName}[${arrayIndex}]${nestedPath ? '.' + nestedPath : ''}` : `${arrayName}${nestedPath ? '.' + nestedPath : ''}`;
        return `hasItem('${fullArrayPath}', '${propertyName}', '${propertyValue}')`;
      }
    );
    
    // Replace array.filter(item => item.property === 'value') with filterItems('arrayPath', 'property', 'value')
    evalCondition = evalCondition.replace(
      /([a-zA-Z_][a-zA-Z0-9_]*)(?:\[(\d+)\])?(?:\.([a-zA-Z_][a-zA-Z0-9_]*))*\.filter\(([a-zA-Z_][a-zA-Z0-9_]*)\s*=>\s*\1\.([a-zA-Z_][a-zA-Z0-9_]*)\s*===\s*['"]([^'"]+)['"]\)/g,
      (match, arrayName, arrayIndex, nestedPath, itemVar, propertyName, propertyValue) => {
        const fullArrayPath = arrayIndex !== undefined ? `${arrayName}[${arrayIndex}]${nestedPath ? '.' + nestedPath : ''}` : `${arrayName}${nestedPath ? '.' + nestedPath : ''}`;
        return `filterItems('${fullArrayPath}', '${propertyName}', '${propertyValue}')`;
      }
    );
    
    // Replace array.map(item => item.property) with mapItems('arrayPath', 'property')
    evalCondition = evalCondition.replace(
      /([a-zA-Z_][a-zA-Z0-9_]*)(?:\[(\d+)\])?(?:\.([a-zA-Z_][a-zA-Z0-9_]*))*\.map\(([a-zA-Z_][a-zA-Z0-9_]*)\s*=>\s*\1\.([a-zA-Z_][a-zA-Z0-9_]*)\)/g,
      (match, arrayName, arrayIndex, nestedPath, itemVar, propertyName) => {
        const fullArrayPath = arrayIndex !== undefined ? `${arrayName}[${arrayIndex}]${nestedPath ? '.' + nestedPath : ''}` : `${arrayName}${nestedPath ? '.' + nestedPath : ''}`;
        return `mapItems('${fullArrayPath}', '${propertyName}')`;
      }
    );
    
    // Replace array.every(item => item.property === 'value') with everyItem('arrayPath', 'property', 'value')
    evalCondition = evalCondition.replace(
      /([a-zA-Z_][a-zA-Z0-9_]*)(?:\[(\d+)\])?(?:\.([a-zA-Z_][a-zA-Z0-9_]*))*\.every\(([a-zA-Z_][a-zA-Z0-9_]*)\s*=>\s*\1\.([a-zA-Z_][a-zA-Z0-9_]*)\s*===\s*['"]([^'"]+)['"]\)/g,
      (match, arrayName, arrayIndex, nestedPath, itemVar, propertyName, propertyValue) => {
        const fullArrayPath = arrayIndex !== undefined ? `${arrayName}[${arrayIndex}]${nestedPath ? '.' + nestedPath : ''}` : `${arrayName}${nestedPath ? '.' + nestedPath : ''}`;
        return `everyItem('${fullArrayPath}', '${propertyName}', '${propertyValue}')`;
      }
    );
    
    // Replace array.length with getArrayLength('arrayPath')
    evalCondition = evalCondition.replace(
      /([a-zA-Z_][a-zA-Z0-9_]*)(?:\[(\d+)\])?(?:\.([a-zA-Z_][a-zA-Z0-9_]*))*\.length/g,
      (match, arrayName, arrayIndex, nestedPath) => {
        const fullArrayPath = arrayIndex !== undefined ? `${arrayName}[${arrayIndex}]${nestedPath ? '.' + nestedPath : ''}` : `${arrayName}${nestedPath ? '.' + nestedPath : ''}`;
        return `getArrayLength('${fullArrayPath}')`;
      }
    );
    
    console.log('Evaluated complex condition:', evalCondition);
    
    // Create a function from the condition and execute it with the context
    const func = new Function(...Object.keys(context), `return ${evalCondition}`);
    return func(...Object.values(context));
    
  } catch (error) {
    console.error('Error evaluating complex condition:', error);
    console.error('Original condition:', condition);
    console.error('Request data:', requestData);
    return false;
  }
};

// Helper function to evaluate custom validation conditions
const evaluateCondition = (condition, requestData) => {
  try {
    // Handle special complex conditions that can't be parsed by regex
    if (condition.includes('.find(') || condition.includes('.filter(') || 
        condition.includes('.map(') || condition.includes('.some(') || 
        condition.includes('.every(')) {
      return evaluateComplexCondition(condition, requestData);
    }
    
    // Replace the condition with actual values
    let evalCondition = condition;
    
    // First, handle simple field names (like ownerId, mobileNumber, etc.)
    // But exclude fields that are part of nested patterns
    const simpleFieldPattern = /\b([a-zA-Z_][a-zA-Z0-9_]*)\b/g;
    let simpleMatch;
    
    // Collect all nested field patterns first to avoid replacing them
    const nestedPatterns = [];
    const nestedPatternRegex = /([a-zA-Z_][a-zA-Z0-9_]*)(?:\[(\d+)\])?(?:\.([a-zA-Z_][a-zA-Z0-9_]*))*(?:\.length)?/g;
    let nestedMatch;
    while ((nestedMatch = nestedPatternRegex.exec(condition)) !== null) {
      nestedPatterns.push(nestedMatch[0]);
    }
    
    while ((simpleMatch = simpleFieldPattern.exec(condition)) !== null) {
      const fieldName = simpleMatch[1];
      
      // Skip JavaScript keywords and operators
      const jsKeywords = ['true', 'false', 'null', 'undefined', 'NaN', 'Infinity', '===', '!==', '&&', '||'];
      if (jsKeywords.includes(fieldName)) {
        continue;
      }
      
      // Skip if this field is part of a nested pattern
      if (nestedPatterns.some(pattern => pattern.startsWith(fieldName + '[') || pattern.startsWith(fieldName + '.'))) {
        continue;
      }
      
      // Check if this field exists in requestData
      if (fieldName in requestData) {
        let value = requestData[fieldName];
        
        // Handle special cases
        if (typeof value === 'string') {
          value = `"${value}"`; // Quote strings for eval
        }

        // Replace the field name with its value
        const fieldRegex = new RegExp(`\\b${fieldName}\\b`, 'g');
        evalCondition = evalCondition.replace(fieldRegex, value);
      }
    }
    
    // Then handle nested field patterns like field1[0].field2.field3
    // This includes complex patterns like field1[0].field2.find(...)
    const nestedFieldPattern = /([a-zA-Z_][a-zA-Z0-9_]*)(?:\[(\d+)\])?(?:\.([a-zA-Z_][a-zA-Z0-9_]*))*(?:\.(length|find|filter|map|some|every))?/g;
    let match;
    
    while ((match = nestedFieldPattern.exec(condition)) !== null) {
      const fullMatch = match[0];
      const fieldName = match[1];
      const arrayIndex = match[2];
      const nestedFields = match[3];
      const methodName = match[4];
      
      // Skip if this is a simple field that was already handled
      if (!arrayIndex && !nestedFields && !methodName) {
        continue;
      }
      
      // Get the value from requestData
      let value = requestData[fieldName];
      
      // Handle array access
      if (arrayIndex !== undefined && value && Array.isArray(value)) {
        value = value[parseInt(arrayIndex)];
      }
      
      // Handle nested field access
      if (nestedFields && value && typeof value === 'object') {
        const nestedParts = nestedFields.split('.');
        for (const part of nestedParts) {
          if (value && typeof value === 'object' && part in value) {
            value = value[part];
          } else {
            value = undefined;
            break;
          }
        }
      }
      
      // Special handling for policyCoverage.length pattern
      if (fullMatch === 'policyRisk[0].policyCoverage.length') {
        const policyRisk = requestData.policyRisk;
        if (policyRisk && policyRisk.length > 0 && policyRisk[0].policyCoverage) {
          value = policyRisk[0].policyCoverage.length;
        } else {
          value = 0;
        }
      } else if (fullMatch.includes('policyRisk[0].policyCoverage.length')) {
        // Handle the case where the pattern might be slightly different
        const policyRisk = requestData.policyRisk;
        if (policyRisk && policyRisk.length > 0 && policyRisk[0].policyCoverage) {
          value = policyRisk[0].policyCoverage.length;
        } else {
          value = 0;
        }
      }
      
      // Handle special cases for array length
      if (fullMatch.endsWith('.length')) {
        if (Array.isArray(value)) {
          value = value.length;
        } else if (value === undefined) {
          value = 0; // Default for missing array
        }
      }
      
      // Handle array methods like .find(), .filter(), etc.
      if (methodName && methodName !== 'length') {
        // For now, we'll handle these specially by evaluating the full expression
        // This is a more complex case that might need custom handling
        if (fullMatch.includes('.find(') || fullMatch.includes('.filter(') || 
            fullMatch.includes('.map(') || fullMatch.includes('.some(') || 
            fullMatch.includes('.every(')) {
          // Skip complex array method expressions for now
          // They will be handled by the fallback evaluation
          continue;
        }
      }
      
      // Replace the pattern in the condition
      if (value !== undefined) {
        // Handle special cases
        if (typeof value === 'string') {
          value = `"${value}"`; // Quote strings for eval
        } else if (typeof value === 'object' && value !== null) {
          // Handle objects - convert to JSON string for safe evaluation
          value = JSON.stringify(value);
        }
        evalCondition = evalCondition.replace(new RegExp(fullMatch.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'g'), value);
      } else {
        // If field doesn't exist, replace with appropriate default
        if (fullMatch.includes('.length')) {
          evalCondition = evalCondition.replace(new RegExp(fullMatch.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'g'), '0');
        } else {
          evalCondition = evalCondition.replace(new RegExp(fullMatch.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'g'), 'undefined');
        }
      }
    }
    
    console.log('Evaluated condition:', evalCondition);
    
    // Evaluate the condition
    return eval(evalCondition);
  } catch (error) {
    console.error('Error evaluating custom validation condition:', error);
    console.error('Original condition:', condition);
    console.error('Request data:', requestData);
    return false;
  }
};

// Helper function to determine response key based on request data and response mapping
const getResponseKey = (requestData, validation, responses) => {
  // First, check custom validation conditions (highest priority)
  if (validation.customValidation) {
    for (const validationName in validation.customValidation) {
      const customValidation = validation.customValidation[validationName];
      if (customValidation.condition) {
        const isValid = evaluateCondition(customValidation.condition, requestData);
        if (isValid) {
          const responseKey = customValidation.responseKey;
          if (responseKey && responses[responseKey]) {
            console.log(`Custom validation '${validationName}' passed, returning ${responseKey} response`);
            return responseKey;
          }
        }
      }
    }
  }
  
  // Then check regular response mapping
  if (validation.responseMapping) {
    for (const field in validation.responseMapping) {
      const fieldValue = getNestedFieldValue(requestData, field);
      if (fieldValue !== undefined) {
        const mapping = validation.responseMapping[field];
        const responseKey = mapping[fieldValue.toString()];
        if (responseKey && responses[responseKey]) {
          console.log(`Found matching field ${field} with value ${fieldValue}, returning ${responseKey} response`);
          return responseKey;
        }
      }
    }
  }

  // Fallback to success response
  return 'success';
};

// Dynamic endpoint generator
const generateEndpoints = () => {
  mockConfig.endpoints.forEach(endpoint => {
    const { path: endpointPath, method, description, validation, responses } = endpoint;
    
    console.log(`🟢 Registering endpoint: ${method} ${endpointPath} - ${description}`);
    
    // Register the endpoint based on method
    app[method.toLowerCase()](endpointPath, (req, res) => {
      try {
        console.log(`${description} endpoint called`);
        console.log('Request data:', method === 'GET' ? req.params : req.body);
        
        let requestData = method === 'GET' ? req.params : req.body;
        
        // Validate required fields
        const requiredFields = validation.requiredFields || validation.requiredParams || [];
        const fieldValidation = validateRequiredFields(requestData, requiredFields);
        
        if (!fieldValidation.isValid) {
          console.log('Missing required fields:', fieldValidation.missingFields);
          return res.status(400).json(responses.error);
        }
        
        // Check if request has required fields and determine response
        if (validation.requiredFields && validation.requiredFields.length > 0) {
          console.log('Valid request, determining response based on data');
          
          // Dynamic response selection based on request data
          const responseKey = getResponseKey(requestData, validation, responses);
          console.log(`Returning ${responseKey} response`);
          return res.json(responses[responseKey]);
        }
        
        // If no validation patterns defined, return success
        console.log('No validation patterns defined, returning success response');
        return res.json(responses.success);
        
      } catch (error) {
        console.error(`Error in ${description} endpoint:`, error);
        res.status(500).json({
          code: 0,
          message: 'Internal server error',
          error: error.message
        });
      }
    });
  });
};

// Generate all endpoints from configuration
generateEndpoints();

// ❌ Fallback for undefined endpoints
app.use((req, res) => {
  res.status(404).json({ 
    error: 'Endpoint not found',
    message: `No mock endpoint configured for ${req.method} ${req.path}`,
    availableEndpoints: mockConfig.endpoints.map(ep => `${ep.method} ${ep.path}`)
  });
});

// 🚀 Start the server
app.listen(PORT, mockConfig.serverConfig.host, () => {
  console.log(`🎯 Dynamic Mock Server Running`);
  console.log(`📍 Server: http://localhost:${PORT}`);
  console.log(`📍 Network: http://192.168.1.6:${PORT}`);
  console.log(`📋 Configured Endpoints:`);
  mockConfig.endpoints.forEach(ep => {
    console.log(`   ${ep.method} ${ep.path} - ${ep.description}`);
  });
  console.log(`📁 Configuration: mockEndpoints.json`);
  console.log(`🔄 Hot reload: Edit mockEndpoints.json and restart server`);
});

// Watch for configuration changes (optional - for development)
if (process.env.NODE_ENV === 'development') {
  const configPath = path.join(__dirname, 'mockEndpoints.json');
  fs.watch(configPath, (eventType, filename) => {
    if (eventType === 'change') {
      console.log('🔄 Configuration file changed, restart server to apply changes');
    }
  });
}
