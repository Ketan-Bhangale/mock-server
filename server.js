const express = require('express');
const cors = require('cors');
const path = require('path');
const fs = require('fs').promises;

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());

// Load mock endpoints configuration
let mockConfig;
try {
  mockConfig = require('./mockEndpoints.json');
} catch (error) {
  console.error('Error loading mockEndpoints.json:', error);
  mockConfig = { endpoints: [] };
}

// Helper function to save endpoints to file
async function saveEndpointsToFile() {
  try {
    await fs.writeFile(
      path.join(__dirname, 'mockEndpoints.json'),
      JSON.stringify(mockConfig, null, 2)
    );
    return true;
  } catch (error) {
    console.error('Error saving endpoints to file:', error);
    return false;
  }
}

// API endpoint to get all endpoints
app.get('/api/endpoints', (req, res) => {
  res.json({
    endpoints: mockConfig.endpoints.map(endpoint => ({
      path: endpoint.path,
      method: endpoint.method,
      description: endpoint.description,
      validation: endpoint.validation,
      responses: endpoint.responses,
      sampleData: endpoint.sampleData
    }))
  });
});

// API endpoint to add new endpoint
app.post('/api/endpoints', async (req, res) => {
  try {
    const { path: endpointPath, method, description, validation, responses } = req.body;

    // Validate required fields
    if (!endpointPath || !method || !description || !responses || !Array.isArray(responses)) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    // Check if endpoint already exists
    const existingEndpoint = mockConfig.endpoints.find(
      ep => ep.path === endpointPath && ep.method.toUpperCase() === method.toUpperCase()
    );

    if (existingEndpoint) {
      return res.status(409).json({ error: 'Endpoint already exists' });
    }

    // Create new endpoint object
    const newEndpoint = {
      path: endpointPath,
      method: method.toUpperCase(),
      description,
      validation: validation || {},
      responses: responses.map(response => ({
        scenario: response.scenario,
        statusCode: response.statusCode,
        responseBody: response.responseBody,
        conditions: response.conditions || ''
      }))
    };

    // Add to endpoints array
    mockConfig.endpoints.push(newEndpoint);

    // Save to file
    const saved = await saveEndpointsToFile();
    if (!saved) {
      return res.status(500).json({ error: 'Failed to save endpoint' });
    }

    res.status(201).json({ 
      message: 'Endpoint added successfully',
      endpoint: newEndpoint
    });
    
  } catch (error) {
    console.error('Error adding endpoint:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Test route to verify routing is working
app.get('/test', (req, res) => {
  res.json({ message: 'Test route working!', endpoints: mockConfig.endpoints.length });
});

// Dynamic endpoint handler for mock endpoints
app.use((req, res, next) => {
  // Skip API routes
  if (req.path.startsWith('/api/')) {
    return next();
  }

  // Skip static asset requests
  if (req.path.startsWith('/assets/') || req.path === '/vite.svg') {
    return next();
  }

  const method = req.method.toUpperCase();
  const path = req.path;

  // Find matching endpoint
  const endpoint = mockConfig.endpoints.find(ep => {
    // Convert path parameters to regex pattern
    const pathPattern = ep.path.replace(/:[^/]+/g, '[^/]+');
    const regex = new RegExp(`^${pathPattern}$`);
    return ep.method.toUpperCase() === method && regex.test(path);
  });

  if (!endpoint) {
    return next(); // Pass to next middleware if no endpoint found
  }

  // Get request data (body for POST/PUT, query params for GET)
  const requestData = method === 'GET' ? req.query : req.body;

  // Validate request if validation rules exist
  if (endpoint.validation) {
    const { requiredFields = [], customConditions = '' } = endpoint.validation;

    // Check required fields
    if (requiredFields.length > 0) {
      const missingFields = requiredFields.filter(field => !requestData[field]);
      if (missingFields.length > 0) {
        return res.status(400).json({
          error: 'Missing required fields',
          missingFields
        });
      }
    }

    // Check custom conditions
    if (customConditions) {
      try {
        const conditionFunction = new Function('requestBody', customConditions);
        const isValid = conditionFunction(requestData);
        if (!isValid) {
          return res.status(400).json({
            error: 'Custom validation failed',
            customCondition: customConditions
          });
        }
      } catch (error) {
        console.error('Error evaluating custom condition:', error);
        return res.status(500).json({
          error: 'Invalid custom validation condition'
        });
      }
    }
  }

      // Determine which response to send based on conditions
    let selectedResponse;
    
    // Handle both old format (responses as object) and new format (responses as array)
    if (Array.isArray(endpoint.responses)) {
      // New format: responses is an array
      selectedResponse = endpoint.responses[0]; // Default to first response

      if (endpoint.responses.length > 1) {
        console.log('Evaluating responses for:', endpoint.path);
        console.log('Request data:', requestData);
        
        let conditionMatched = false;
        
        // Find response that matches conditions
        for (const response of endpoint.responses) {
          console.log('Checking response:', response.scenario, 'with conditions:', response.conditions);
          
          if (response.conditions && response.conditions.trim() !== '') {
            try {
              const conditionFunction = new Function('requestBody', response.conditions);
              const result = conditionFunction(requestData);
              console.log('Condition result for', response.scenario, ':', result);
              
              if (result) {
                selectedResponse = response;
                conditionMatched = true;
                console.log('Selected response:', response.scenario);
            break;
              }
            } catch (error) {
              console.error('Error evaluating response condition:', error);
            }
          }
        }
        
        // If no condition matched, look for a response with empty conditions (fallback)
        if (!conditionMatched) {
          console.log('No condition matched, looking for fallback response');
          const fallbackResponse = endpoint.responses.find(response => 
            !response.conditions || response.conditions.trim() === ''
          );
          if (fallbackResponse) {
            selectedResponse = fallbackResponse;
            console.log('Selected fallback response:', fallbackResponse.scenario);
          }
        }
      }
  } else {
    // Old format: responses is an object with keys like 'success', 'error', etc.
    // Convert old format to new format for consistency
    const responses = endpoint.responses;
    const convertedResponses = [];
    
    // Convert each response to the new format
    Object.entries(responses).forEach(([key, responseBody]) => {
      let conditions = '';
      let statusCode = 200;
      
      // Set appropriate status codes based on response key
      if (key === 'error' || key === 'invalidData' || key === 'validationError') {
        statusCode = 400;
      } else if (key === 'notFound') {
        statusCode = 404;
      } else if (key === 'unauthorized') {
        statusCode = 401;
      }
      
      // Convert old customValidation to response conditions
      if (endpoint.validation && endpoint.validation.customValidation) {
        for (const [validationKey, validation] of Object.entries(endpoint.validation.customValidation)) {
          if (validation.responseKey === key) {
            // Convert old condition format to new format
            const oldCondition = validation.condition;
            // Replace direct variable references with requestBody.variableName
            const newCondition = oldCondition.replace(/(\w+)/g, 'requestBody.$1');
            conditions = `return ${newCondition};`;
            break;
          }
        }
      }
      
      convertedResponses.push({
        scenario: key.charAt(0).toUpperCase() + key.slice(1), // Capitalize first letter
        statusCode: statusCode,
        responseBody: responseBody,
        conditions: conditions
      });
    });
    
    // Use the converted responses
    selectedResponse = convertedResponses[0]; // Default to first response
    
    if (convertedResponses.length > 1) {
      // Find response that matches conditions
      for (const response of convertedResponses) {
        if (response.conditions) {
          try {
            const conditionFunction = new Function('requestBody', response.conditions);
            if (conditionFunction(requestData)) {
              selectedResponse = response;
              break;
            }
  } catch (error) {
            console.error('Error evaluating response condition:', error);
          }
        }
      }
    }
  }
  
  // Send response
  if (selectedResponse) {
    res.status(selectedResponse.statusCode).json(selectedResponse.responseBody);
  } else {
    res.status(500).json({ error: 'No response configuration found' });
  }
});



// Serve static files (after dynamic endpoint handling)
app.use('/assets', express.static(path.join(__dirname, 'public', 'assets')));
app.use('/vite.svg', express.static(path.join(__dirname, 'public', 'vite.svg')));

// Catch-all route for client-side routing (only for non-API routes)
app.get('*', (req, res) => {
  // Skip API routes
  if (req.path.startsWith('/api/')) {
    return res.status(404).json({ error: 'API endpoint not found' });
  }
  
  // Serve index.html for all other routes (client-side routing)
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.listen(PORT, () => {
  console.log(`Mock server running on http://localhost:${PORT}`);
  console.log(`Web GUI available at http://localhost:${PORT}`);
});
