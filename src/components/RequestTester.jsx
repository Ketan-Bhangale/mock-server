import React, { useState, useEffect } from 'react'

const RequestTester = ({ endpoints, onTest, selectedEndpoint: initialSelectedEndpoint }) => {
  const [selectedEndpoint, setSelectedEndpoint] = useState(initialSelectedEndpoint?.path || '')
  const [requestData, setRequestData] = useState('')
  const [urlParams, setUrlParams] = useState('')
  const [response, setResponse] = useState(null)
  const [loading, setLoading] = useState(false)
  const [requestHistory, setRequestHistory] = useState([])
  const [selectedScenario, setSelectedScenario] = useState('default')

  const selectedEndpointData = endpoints.find(ep => ep.path === selectedEndpoint)
  const isGetRequest = selectedEndpointData?.method.toUpperCase() === 'GET'

  // Update selectedEndpoint when prop changes
  useEffect(() => {
    if (initialSelectedEndpoint?.path) {
      setSelectedEndpoint(initialSelectedEndpoint.path)
      setRequestData('')
      setUrlParams('')
      setResponse(null)
      setSelectedScenario('default')
    }
  }, [initialSelectedEndpoint])

  const handleTest = async () => {
    if (!selectedEndpoint) return

    setLoading(true)
    setResponse(null)

    try {
      let parsedData = null
      let finalPath = selectedEndpoint

      if (isGetRequest) {
        // Handle GET request with URL parameters
        if (urlParams.trim()) {
          const params = urlParams.trim()
          finalPath = `${selectedEndpoint}${selectedEndpoint.includes('?') ? '&' : '?'}${params}`
        }
      } else {
        // Handle POST/PUT requests with request body
        if (requestData.trim()) {
          try {
            parsedData = JSON.parse(requestData)
          } catch (e) {
            setResponse({
              success: false,
              status: 0,
              data: { error: 'Invalid JSON in request data' }
            })
            setLoading(false)
            return
          }
        }
      }

      const result = await onTest(selectedEndpointData.method, finalPath, parsedData)
      setResponse(result)

      // Add to history
      const historyItem = {
        id: Date.now(),
        endpoint: finalPath,
        method: selectedEndpointData.method,
        requestData: isGetRequest ? urlParams : parsedData,
        response: result,
        timestamp: new Date().toISOString()
      }
      setRequestHistory(prev => [historyItem, ...prev.slice(0, 9)]) // Keep last 10
    } catch (error) {
      setResponse({
        success: false,
        status: 0,
        data: { error: error.message }
      })
    } finally {
      setLoading(false)
    }
  }

  const formatJSON = (obj) => {
    try {
      return JSON.stringify(obj, null, 2)
    } catch (e) {
      return String(obj)
    }
  }

  const getMethodColor = (method) => {
    const colors = {
      GET: '#61dafb',
      POST: '#28a745',
      PUT: '#ffc107',
      DELETE: '#dc3545'
    }
    return colors[method] || '#61dafb'
  }

  const handleEndpointChange = (endpointPath) => {
    setSelectedEndpoint(endpointPath)
    setRequestData('')
    setUrlParams('')
    setResponse(null)
    setSelectedScenario('default')
  }

  // Generate sample request data based on endpoint requirements
  const generateSampleData = () => {
    if (!selectedEndpointData) return {}

    const sampleData = {}

    // Check if user has provided sample data in endpoint configuration
    if (selectedEndpointData.sampleData) {
      Object.assign(sampleData, selectedEndpointData.sampleData)
    }

    // Add required fields with generic sample values (only if not provided by user)
    if (selectedEndpointData.validation?.requiredFields) {
      selectedEndpointData.validation.requiredFields.forEach(field => {
        if (!sampleData[field]) {
          sampleData[field] = generateGenericSampleValue(field)
        }
      })
    }

    // Only extract extra variables from conditions for non-default scenarios
    if (selectedScenario !== 'default') {
      // Extract variables from conditions that might not be in required fields
      if (selectedEndpointData.responses) {
        selectedEndpointData.responses.forEach(response => {
          if (response.conditions) {
            // Extract variables from conditions using regex
            const variableMatches = response.conditions.match(/requestBody\.(\w+)/g)
            if (variableMatches) {
              variableMatches.forEach(match => {
                const variableName = match.replace('requestBody.', '')
                if (!sampleData[variableName]) {
                  sampleData[variableName] = generateGenericSampleValue(variableName)
                }
              })
            }
          }
        })
      }
    }

    return sampleData
  }

  const handlePrefillData = () => {
    const sampleData = generateSampleData()
    if (isGetRequest) {
      // For GET requests, convert to URL parameters
      const params = Object.entries(sampleData)
        .map(([key, value]) => `${key}=${encodeURIComponent(value)}`)
        .join('&')
      setUrlParams(params)
    } else {
      // For POST/PUT requests, set as JSON
      setRequestData(JSON.stringify(sampleData, null, 2))
    }
  }

  // Generate generic sample values without making assumptions
  const generateGenericSampleValue = (fieldName) => {
    const name = fieldName.toLowerCase()
    
    // Only use basic type inference, no domain-specific values
    if (name.includes('id')) return 'sample_id'
    if (name.includes('email')) return 'sample@example.com'
    if (name.includes('mobile') || name.includes('phone')) return 'sample_phone'
    if (name.includes('otp')) return 'sample_otp'
    if (name.includes('reference')) return 'sample_reference'
    if (name.includes('session')) return 'sample_session'
    if (name.includes('plan')) return 1
    if (name.includes('dob')) return 'sample_dob'
    if (name.includes('transaction')) return 'sample_transaction'
    if (name.includes('user')) return 'sample_user'
    if (name.includes('product')) return 'sample_product'
    if (name.includes('policy')) return 'sample_policy'
    if (name.includes('coverage')) return 'sample_coverage'
    if (name.includes('claim')) return 'sample_claim'
    
    // Numeric patterns
    if (name.includes('amount') || name.includes('price') || name.includes('cost')) return 100
    if (name.includes('quantity') || name.includes('count') || name.includes('number')) return 1
    if (name.includes('percentage') || name.includes('rate')) return 0.1
    
    // Boolean patterns
    if (name.includes('is') || name.includes('has') || name.includes('can') || name.includes('should')) return true
    if (name.includes('not') || name.includes('no')) return false
    
    // Date patterns
    if (name.includes('date') || name.includes('time')) return 'sample_date'
    
    // Array patterns
    if (name.includes('list') || name.includes('array') || name.includes('items')) return []
    
    // Object patterns
    if (name.includes('object') || name.includes('data') || name.includes('config')) return {}
    
    // Default generic value
    return `sample_${fieldName}`
  }

  // Generate different test scenarios for complex endpoints
  const generateScenarioData = (scenario) => {
    if (!selectedEndpointData) return {}

    // Always start with user-provided sample data as base
    const baseData = generateSampleData()

    // For default scenario, always use user-provided sample data
    if (scenario === 'default') {
      return baseData
    }

    // For other scenarios, start with user sample data and enhance with condition-specific data
    const scenarioData = { ...baseData }

    // Dynamically generate scenarios based on endpoint conditions
    const scenarios = generateDynamicScenarios()
    
    if (scenarios[scenario]) {
      // Only add condition-specific data that doesn't exist in user sample data
      Object.keys(scenarios[scenario]).forEach(key => {
        if (!(key in scenarioData)) {
          scenarioData[key] = scenarios[scenario][key]
        }
      })
    }

    return scenarioData
  }

  // Dynamically generate test scenarios based on endpoint analysis
  const generateDynamicScenarios = () => {
    if (!selectedEndpointData) return {}

    const scenarios = {}

    // Analyze responses to create scenarios (excluding default)
    if (selectedEndpointData.responses) {
      selectedEndpointData.responses.forEach((response, index) => {
        if (response.conditions && response.conditions !== 'return false;') {
          const scenarioName = response.scenario.toLowerCase().replace(/[^a-z0-9]/g, '')
          
          // Generate scenario data based on condition analysis
          const scenarioData = analyzeConditionAndGenerateData(response.conditions)
          
          if (Object.keys(scenarioData).length > 0) {
            scenarios[scenarioName] = scenarioData
          }
        }
      })
    }

    return scenarios
  }

  // Analyze condition and generate appropriate test data
  const analyzeConditionAndGenerateData = (condition) => {
    const data = {}
    
    // Extract variables from condition - improved to handle all variables
    const variableMatches = condition.match(/requestBody\.(\w+)/g)
    if (variableMatches) {
      // Remove duplicates and process each unique variable
      const uniqueVariables = [...new Set(variableMatches)]
      uniqueVariables.forEach(match => {
        const variableName = match.replace('requestBody.', '')
        
        // Skip if we already processed this variable
        if (data[variableName]) return
        
        // Generate appropriate value based on condition logic
        if (condition.includes(`${variableName} === `)) {
          // Extract the expected value from condition - handle complex conditions
          // Use a more specific regex to avoid matching the entire condition
          const valueMatch = condition.match(new RegExp(`${variableName}\\s*===?\\s*['"]?([^'"]+?)['"]?(?=\\s*[&|)]|\\s*$)`))
          if (valueMatch) {
            const value = valueMatch[1]
            // Try to parse as number if it's numeric
            if (!isNaN(value) && value !== '') {
              data[variableName] = parseInt(value)
            } else {
              data[variableName] = value
            }
          } else {
            // Fallback: try a simpler regex if the complex one fails
            const simpleMatch = condition.match(new RegExp(`${variableName}\\s*===?\\s*['"]?([^'"]+)['"]?`))
            if (simpleMatch) {
              const value = simpleMatch[1]
              if (!isNaN(value) && value !== '') {
                data[variableName] = parseInt(value)
              } else {
                data[variableName] = value
              }
            }
          }
        } else if (condition.includes(`${variableName} !== `)) {
          // For inequality, provide a different value
          const valueMatch = condition.match(new RegExp(`${variableName}\\s*!==?\\s*['"]?([^'"]+)['"]?`))
          if (valueMatch) {
            const value = valueMatch[1]
            // Provide a different value to trigger the condition
            if (!isNaN(value) && value !== '') {
              data[variableName] = parseInt(value) + 1
            } else {
              data[variableName] = 'different_value'
            }
          }
        } else if (condition.includes(`${variableName}.length === 0`)) {
          // Empty array/string condition
          data[variableName] = []
        } else if (condition.includes(`${variableName}.length > 0`)) {
          // Non-empty array condition
          data[variableName] = ['sample_item']
        } else if (condition.includes(`${variableName}.find(`)) {
          // Array find condition - create array with matching item
          // Try multiple patterns to match different find conditions
          let findMatch = null
          let propertyName = null
          let expectedValue = null
          
          // Pattern 1: .find(coverage => coverage.coverageCode === 'OPEL')
          findMatch = condition.match(/\.find\(coverage\s*=>\s*coverage\.(\w+)\s*===?\s*['"]?([^'"]+)['"]?/)
          if (findMatch) {
            propertyName = findMatch[1]
            expectedValue = findMatch[2]
          } else {
            // Pattern 2: .find(item => item.property === value)
            findMatch = condition.match(/\.find\([^)]*=>[^)]*\.(\w+)\s*===?\s*['"]?([^'"]+)['"]?/)
            if (findMatch) {
              propertyName = findMatch[1]
              expectedValue = findMatch[2]
            }
          }
          
          if (propertyName && expectedValue) {
            data[variableName] = [{ [propertyName]: expectedValue }]
          } else {
            // Generic find condition
            data[variableName] = [{ id: 'found_item' }]
          }
        } else if (condition.includes(`${variableName}[0]`)) {
          // Array access condition
          data[variableName] = [{}]
        } else if (condition.includes(`${variableName} && `)) {
          // Logical AND condition - variable must exist
          data[variableName] = generateGenericSampleValue(variableName)
        } else if (condition.includes(`${variableName} < `) || condition.includes(`${variableName} > `)) {
          // Numeric comparison
          const numMatch = condition.match(new RegExp(`${variableName}\\s*([<>])\\s*(\\d+)`))
          if (numMatch) {
            const operator = numMatch[1]
            const value = parseInt(numMatch[2])
            if (operator === '<') {
              data[variableName] = value - 1
            } else {
              data[variableName] = value + 1
            }
          }
        } else if (condition.includes(`${variableName} >= `) || condition.includes(`${variableName} <= `)) {
          // Numeric comparison with equals
          const numMatch = condition.match(new RegExp(`${variableName}\\s*([<>]=)\\s*(\\d+)`))
          if (numMatch) {
            const operator = numMatch[1]
            const value = parseInt(numMatch[2])
            if (operator === '<=') {
              data[variableName] = value
            } else {
              data[variableName] = value
            }
          }
        } else {
          // Default value based on variable name
          data[variableName] = generateGenericSampleValue(variableName)
        }
      })
    }

    // Handle complex nested conditions (like policyRisk[0].policyCoverage)
    const nestedMatches = condition.match(/requestBody\.(\w+)\[(\d+)\]\.(\w+)/g)
    if (nestedMatches) {
      nestedMatches.forEach(match => {
        const parts = match.match(/requestBody\.(\w+)\[(\d+)\]\.(\w+)/)
        if (parts) {
          const arrayName = parts[1]
          const index = parseInt(parts[2])
          const propertyName = parts[3]
          
          // Initialize array if it doesn't exist
          if (!data[arrayName]) {
            data[arrayName] = []
          }
          
          // Ensure array has enough elements
          while (data[arrayName].length <= index) {
            data[arrayName].push({})
          }
          
          // Set the property value based on condition
          if (condition.includes(`${match}.length === 0`)) {
            data[arrayName][index][propertyName] = []
          } else if (condition.includes(`${match}.length > 0`)) {
            data[arrayName][index][propertyName] = ['sample_item']
          } else if (condition.includes(`${match}.find(`)) {
            // Try to extract from the specific find pattern for coverage
            let findMatch = condition.match(/\.find\(coverage\s*=>\s*coverage\.(\w+)\s*===?\s*['"]?([^'"]+)['"]?/)
            if (findMatch) {
              const findProperty = findMatch[1]
              const findValue = findMatch[2]
              data[arrayName][index][propertyName] = [{ [findProperty]: findValue }]
            } else {
              // Try generic find pattern
              findMatch = condition.match(new RegExp(`${propertyName}\\) => [^)]*\\.(\\w+)\\s*===?\\s*['"]?([^'"]+)['"]?`))
              if (findMatch) {
                const findProperty = findMatch[1]
                const findValue = findMatch[2]
                data[arrayName][index][propertyName] = [{ [findProperty]: findValue }]
              } else {
                data[arrayName][index][propertyName] = [{ id: 'found_item' }]
              }
            }
          } else {
            data[arrayName][index][propertyName] = generateGenericSampleValue(propertyName)
          }
        }
      })
    }

    return data
  }

  // Generate default value based on variable name patterns
  const generateDefaultValueForVariable = (variableName) => {
    return generateGenericSampleValue(variableName)
  }

  // Get available scenarios for the current endpoint
  const getAvailableScenarios = () => {
    const scenarios = generateDynamicScenarios()
    const availableScenarios = [
      { value: 'default', label: 'Default' }
    ]
    
    // Add condition-based scenarios
    Object.keys(scenarios).forEach(key => {
      availableScenarios.push({
        value: key,
        label: key.replace(/([A-Z])/g, ' $1').replace(/^./, str => str.toUpperCase())
      })
    })
    
    return availableScenarios
  }

  const handleScenarioChange = (scenario) => {
    setSelectedScenario(scenario)
    const scenarioData = generateScenarioData(scenario)
    
    // Show scenario requirements and suggested data
    const scenarioRequirements = getScenarioRequirements(scenario)
    
    if (isGetRequest) {
      const params = Object.entries(scenarioData)
        .map(([key, value]) => `${key}=${encodeURIComponent(value)}`)
        .join('&')
      setUrlParams(params)
    } else {
      setRequestData(JSON.stringify(scenarioData, null, 2))
    }
  }

  // Get scenario requirements and suggested data format
  const getScenarioRequirements = (scenario) => {
    if (!selectedEndpointData || scenario === 'default') {
      return {
        description: 'Use the sample data provided in the endpoint configuration',
        requiredData: generateSampleData(),
        condition: null
      }
    }

    // Find the response for this scenario
    const response = selectedEndpointData.responses?.find(r => 
      r.scenario.toLowerCase().replace(/[^a-z0-9]/g, '') === scenario
    )

    if (!response) {
      return {
        description: 'Scenario not found',
        requiredData: {},
        condition: null
      }
    }

    return {
      description: `To trigger "${response.scenario}" response (Status: ${response.statusCode})`,
      requiredData: analyzeConditionAndGenerateData(response.conditions),
      condition: response.conditions
    }
  }

  return (
    <div className="request-tester-grid" style={{ 
      display: 'grid', 
      gridTemplateColumns: '1fr 1fr 350px', 
      gap: '20px',
      maxWidth: '1800px',
      margin: '0 auto',
      padding: '20px',
      background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
      height: '100%',
      fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
      boxSizing: 'border-box',
      overflow: 'hidden',
      flex: 1
    }}>
      {/* Left Panel - Request */}
      <div className="request-panel" style={{ 
        background: 'rgba(255, 255, 255, 0.95)', 
        padding: '30px', 
        borderRadius: '20px', 
        boxShadow: '0 20px 40px rgba(0,0,0,0.1)',
        backdropFilter: 'blur(10px)',
        boxSizing: 'border-box',
        overflow: 'hidden',
        display: 'flex',
        flexDirection: 'column',
        height: '100%'
      }}>
        <div style={{
          display: 'flex',
          alignItems: 'center',
          gap: '12px',
          marginBottom: '25px',
          flexShrink: 0
        }}>
          <div style={{
            background: 'linear-gradient(135deg, #007bff, #0056b3)',
            borderRadius: '50%',
            width: '40px',
            height: '40px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: 'white',
            fontSize: '18px'
          }}>
            📤
          </div>
          <h3 style={{
            margin: '0',
            fontSize: '24px',
            fontWeight: '600',
            color: '#2c3e50'
          }}>
            Request
          </h3>
        </div>
        
        <div style={{
          flexGrow: 1,
          overflow: 'auto',
          display: 'flex',
          flexDirection: 'column',
          gap: '20px',
          marginBottom: '20px'
        }}>
          <div style={{ marginBottom: '20px' }}>
            <label style={{ 
              display: 'block', 
              marginBottom: '8px', 
              fontWeight: '600',
              fontSize: '14px',
              color: '#495057'
            }}>
              Select Endpoint:
            </label>
            <select 
              value={selectedEndpoint}
              onChange={(e) => handleEndpointChange(e.target.value)}
              style={{
                width: '100%',
                padding: '12px 16px',
                border: '2px solid #e9ecef',
                borderRadius: '12px',
                fontSize: '14px',
                transition: 'all 0.3s ease',
                background: 'white',
                cursor: 'pointer',
                boxSizing: 'border-box',
                maxWidth: '100%'
              }}
              onFocus={(e) => e.target.style.borderColor = '#007bff'}
              onBlur={(e) => e.target.style.borderColor = '#e9ecef'}
            >
              <option value="">Choose an endpoint...</option>
              {endpoints.map((endpoint, index) => (
                <option key={index} value={endpoint.path}>
                  {endpoint.method} {endpoint.path}
                </option>
              ))}
            </select>
          </div>

          {selectedEndpointData && (
            <div style={{ 
              background: 'linear-gradient(135deg, #f8f9fa, #e9ecef)', 
              padding: '20px', 
              borderRadius: '12px', 
              marginBottom: '20px',
              borderLeft: `4px solid ${getMethodColor(selectedEndpointData.method)}`,
              border: '1px solid #dee2e6'
            }}>
              <div style={{
                display: 'flex',
                alignItems: 'center',
                gap: '10px',
                marginBottom: '8px'
              }}>
                <span style={{
                  background: getMethodColor(selectedEndpointData.method),
                  color: 'white',
                  padding: '4px 8px',
                  borderRadius: '6px',
                  fontSize: '12px',
                  fontWeight: 'bold',
                  textTransform: 'uppercase'
                }}>
                  {selectedEndpointData.method}
                </span>
                <span style={{
                  fontFamily: 'monospace',
                  fontSize: '14px',
                  color: '#495057',
                  fontWeight: '500'
                }}>
                  {selectedEndpointData.path}
                </span>
              </div>
              <div style={{ 
                color: '#666', 
                fontSize: '14px', 
                marginBottom: '8px',
                lineHeight: '1.5'
              }}>
                {selectedEndpointData.description}
              </div>
              {initialSelectedEndpoint?.path === selectedEndpoint && (
                <div style={{ 
                  color: '#28a745', 
                  fontSize: '12px',
                  fontStyle: 'italic',
                  fontWeight: '600',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '5px'
                }}>
                  🎯 Pre-selected from endpoint card
                </div>
              )}
            </div>
          )}

          {isGetRequest ? (
            /* GET Request - URL Parameters */
            <div style={{ marginBottom: '20px' }}>
              <label style={{ 
                display: 'block', 
                marginBottom: '8px', 
                fontWeight: '600',
                fontSize: '14px',
                color: '#495057'
              }}>
                URL Parameters:
              </label>
              <textarea
                placeholder="Enter URL parameters (e.g., id=123&type=user&status=active)..."
                value={urlParams}
                onChange={(e) => setUrlParams(e.target.value)}
                style={{
                  width: '100%',
                  minHeight: '120px',
                  maxHeight: '200px',
                  padding: '12px 16px',
                  border: '2px solid #e9ecef',
                  borderRadius: '12px',
                  fontFamily: 'monospace',
                  fontSize: '13px',
                  transition: 'all 0.3s ease',
                  background: 'white',
                  resize: 'vertical',
                  boxSizing: 'border-box',
                  maxWidth: '100%'
                }}
                onFocus={(e) => e.target.style.borderColor = '#007bff'}
                onBlur={(e) => e.target.style.borderColor = '#e9ecef'}
              />
              <small style={{ 
                color: '#6c757d', 
                fontSize: '12px', 
                display: 'block', 
                marginTop: '8px',
                fontStyle: 'italic'
              }}>
                Format: param1=value1&param2=value2 (no leading ?)
              </small>
            </div>
          ) : (
            /* POST/PUT Request - Request Body */
            <div style={{ marginBottom: '20px' }}>
              <label style={{ 
                display: 'block', 
                marginBottom: '8px', 
                fontWeight: '600',
                fontSize: '14px',
                color: '#495057'
              }}>
                Request Data (JSON):
              </label>
              <textarea
                placeholder="Enter JSON request data..."
                value={requestData}
                onChange={(e) => setRequestData(e.target.value)}
                style={{
                  width: '100%',
                  minHeight: '180px',
                  maxHeight: '250px',
                  padding: '12px 16px',
                  border: '2px solid #e9ecef',
                  borderRadius: '12px',
                  fontFamily: 'monospace',
                  fontSize: '13px',
                  transition: 'all 0.3s ease',
                  background: 'white',
                  resize: 'vertical',
                  boxSizing: 'border-box',
                  maxWidth: '100%'
                }}
                onFocus={(e) => e.target.style.borderColor = '#007bff'}
                onBlur={(e) => e.target.style.borderColor = '#e9ecef'}
              />
            </div>
          )}

          {/* Prefill Button */}
          {selectedEndpointData && (
            <div style={{ marginBottom: '20px' }}>
              <button 
                className="prefill-button"
                onClick={handlePrefillData}
                style={{ 
                  width: '100%',
                  padding: '12px 16px',
                  background: 'linear-gradient(135deg, #6c757d, #5a6268)',
                  color: 'white',
                  border: 'none',
                  borderRadius: '12px',
                  cursor: 'pointer',
                  fontSize: '14px',
                  fontWeight: '600',
                  transition: 'all 0.3s ease',
                  boxShadow: '0 4px 15px rgba(108, 117, 125, 0.3)'
                }}
                onMouseOver={(e) => e.target.style.transform = 'translateY(-2px)'}
                onMouseOut={(e) => e.target.style.transform = 'translateY(0)'}
              >
                📝 Prefill Sample Data
              </button>
              <small style={{ 
                color: '#6c757d', 
                fontSize: '12px', 
                display: 'block', 
                marginTop: '8px',
                fontStyle: 'italic'
              }}>
                Automatically fills request data based on endpoint requirements
              </small>
              
              {/* Help section for user-defined sample data */}
              <div style={{ 
                marginTop: '15px', 
                padding: '15px', 
                background: 'linear-gradient(135deg, #f8f9fa, #e9ecef)', 
                borderRadius: '12px', 
                fontSize: '12px',
                border: '1px solid #dee2e6'
              }}>
                <strong>💡 Tip:</strong> Add your own sample data to endpoints by including a <code>sampleData</code> object in your endpoint configuration:
                <pre style={{ 
                  marginTop: '8px', 
                  fontSize: '11px', 
                  background: 'white', 
                  padding: '10px', 
                  borderRadius: '8px', 
                  border: '1px solid #e9ecef',
                  overflow: 'auto'
                }}>
{`{
  "path": "/your/endpoint",
  "method": "POST",
  "sampleData": {
    "userId": "your_test_user_id",
    "email": "test@example.com"
  }
}`}
                </pre>
              </div>

              {/* Test Scenarios for Complex Endpoints */}
              {getAvailableScenarios().length > 1 && (
                <div style={{ marginTop: '20px' }}>
                  <label style={{ 
                    display: 'block', 
                    marginBottom: '8px', 
                    fontWeight: '600', 
                    fontSize: '14px',
                    color: '#495057'
                  }}>
                    Test Scenarios:
                  </label>
                  <select 
                    value={selectedScenario}
                    onChange={(e) => handleScenarioChange(e.target.value)}
                    style={{
                      width: '100%',
                      padding: '12px 16px',
                      border: '2px solid #e9ecef',
                      borderRadius: '12px',
                      fontSize: '14px',
                      transition: 'all 0.3s ease',
                      background: 'white',
                      cursor: 'pointer',
                      boxSizing: 'border-box',
                      maxWidth: '100%'
                    }}
                    onFocus={(e) => e.target.style.borderColor = '#007bff'}
                    onBlur={(e) => e.target.style.borderColor = '#e9ecef'}
                  >
                    {getAvailableScenarios().map(scenario => (
                      <option key={scenario.value} value={scenario.value}>
                        {scenario.label}
                      </option>
                    ))}
                  </select>
                  <small style={{ 
                    color: '#6c757d', 
                    fontSize: '12px', 
                    display: 'block', 
                    marginTop: '8px',
                    fontStyle: 'italic'
                  }}>
                    Select different test scenarios to trigger various response conditions
                  </small>
                  
                  {/* Scenario Requirements Display */}
                  {selectedScenario && selectedScenario !== 'default' && (
                    <div style={{ 
                      marginTop: '15px', 
                      padding: '20px', 
                      background: 'linear-gradient(135deg, #e3f2fd, #bbdefb)', 
                      borderRadius: '12px', 
                      border: '2px solid #2196f3',
                      fontSize: '13px'
                    }}>
                      <div style={{ 
                        fontWeight: '600', 
                        marginBottom: '10px', 
                        color: '#1976d2',
                        fontSize: '14px'
                      }}>
                        🎯 Scenario Requirements:
                      </div>
                      <div style={{ 
                        marginBottom: '12px', 
                        color: '#333',
                        lineHeight: '1.5'
                      }}>
                        {getScenarioRequirements(selectedScenario).description}
                      </div>
                      {getScenarioRequirements(selectedScenario).condition && (
                        <div style={{ marginBottom: '12px' }}>
                          <strong>Condition:</strong>
                          <code style={{ 
                            display: 'block', 
                            background: '#f5f5f5', 
                            padding: '8px', 
                            borderRadius: '6px', 
                            marginTop: '6px',
                            fontSize: '12px',
                            color: '#d32f2f',
                            border: '1px solid #ffcdd2'
                          }}>
                            {getScenarioRequirements(selectedScenario).condition}
                          </code>
                        </div>
                      )}
                      <div>
                        <strong>Constructed Request Body:</strong>
                        <pre style={{ 
                          background: '#f5f5f5', 
                          padding: '10px', 
                          borderRadius: '6px', 
                          marginTop: '6px',
                          fontSize: '11px',
                          overflow: 'auto',
                          maxHeight: '120px',
                          border: '1px solid #e0e0e0'
                        }}>
                          {JSON.stringify(getScenarioRequirements(selectedScenario).requiredData, null, 2)}
                        </pre>
                      </div>
                      <button 
                        onClick={() => {
                          const requirements = getScenarioRequirements(selectedScenario)
                          if (isGetRequest) {
                            const params = Object.entries(requirements.requiredData)
                              .map(([key, value]) => `${key}=${encodeURIComponent(value)}`)
                              .join('&')
                            setUrlParams(params)
                          } else {
                            setRequestData(JSON.stringify(requirements.requiredData, null, 2))
                          }
                        }}
                        style={{
                          marginTop: '12px',
                          padding: '8px 16px',
                          background: 'linear-gradient(135deg, #2196f3, #1976d2)',
                          color: 'white',
                          border: 'none',
                          borderRadius: '8px',
                          cursor: 'pointer',
                          fontSize: '12px',
                          fontWeight: '600',
                          transition: 'all 0.3s ease'
                        }}
                        onMouseOver={(e) => e.target.style.transform = 'translateY(-1px)'}
                        onMouseOut={(e) => e.target.style.transform = 'translateY(0)'}
                      >
                        📝 Use Constructed Data
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

         <button 
           className="test-button"
           onClick={handleTest}
           disabled={loading || !selectedEndpoint}
           style={{ 
             width: '100%',
             padding: '15px 20px',
             background: 'linear-gradient(135deg, #007bff, #0056b3)',
             color: 'white',
             border: 'none',
             borderRadius: '12px',
             cursor: loading || !selectedEndpoint ? 'not-allowed' : 'pointer',
             fontSize: '16px',
             fontWeight: '600',
             transition: 'all 0.3s ease',
             boxShadow: '0 4px 15px rgba(0, 123, 255, 0.3)',
             opacity: loading || !selectedEndpoint ? 0.6 : 1,
             flexShrink: 0
           }}
           onMouseOver={(e) => !loading && selectedEndpoint && (e.target.style.transform = 'translateY(-2px)')}
           onMouseOut={(e) => !loading && selectedEndpoint && (e.target.style.transform = 'translateY(0)')}
         >
           {loading ? (
             <>
               <span className="loading" style={{ marginRight: '8px' }}></span>
               Testing...
             </>
           ) : (
             `Send ${selectedEndpointData?.method || 'Request'}`
           )}
         </button>
       </div>
       </div>

      {/* Right Panel - Response */}
      <div className="response-panel" style={{ 
        background: 'rgba(255, 255, 255, 0.95)', 
        padding: '30px', 
        borderRadius: '20px', 
        boxShadow: '0 20px 40px rgba(0,0,0,0.1)',
        backdropFilter: 'blur(10px)',
        boxSizing: 'border-box',
        overflow: 'hidden',
        display: 'flex',
        flexDirection: 'column',
        height: '100%'
      }}>
        <div style={{
          display: 'flex',
          alignItems: 'center',
          gap: '12px',
          marginBottom: '25px',
          flexShrink: 0
        }}>
          <div style={{
            background: 'linear-gradient(135deg, #28a745, #1e7e34)',
            borderRadius: '50%',
            width: '40px',
            height: '40px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: 'white',
            fontSize: '18px'
          }}>
            📥
          </div>
          <h3 style={{
            margin: '0',
            fontSize: '24px',
            fontWeight: '600',
            color: '#2c3e50'
          }}>
            Response
          </h3>
        </div>
        
        {response ? (
          <div style={{
            display: 'flex',
            flexDirection: 'column',
            flexGrow: 1,
            minHeight: 0
          }}>
            <div style={{ 
              marginBottom: '20px',
              flexShrink: 0
            }}>
              <strong style={{ fontSize: '14px', color: '#495057' }}>Status: </strong>
              <span className={response.success ? 'status-success' : 'status-error'} style={{
                padding: '4px 8px',
                borderRadius: '6px',
                fontSize: '12px',
                fontWeight: '600',
                background: response.success ? 'rgba(40, 167, 69, 0.1)' : 'rgba(220, 53, 69, 0.1)',
                color: response.success ? '#28a745' : '#dc3545'
              }}>
                {response.status}
              </span>
            </div>
            
            <div className="response-viewer" style={{
              background: 'linear-gradient(135deg, #f8f9fa, #e9ecef)',
              border: '1px solid #dee2e6',
              borderRadius: '12px',
              padding: '20px',
              fontFamily: 'monospace',
              fontSize: '13px',
              flexGrow: 1,
              minHeight: '200px',
              overflow: 'auto',
              display: 'flex',
              flexDirection: 'column'
            }}>
              <div className="json-formatter" style={{
                whiteSpace: 'pre-wrap',
                color: '#333',
                lineHeight: '1.5',
                flexGrow: 1,
                overflow: 'auto'
              }}>
                {formatJSON(response.data)}
              </div>
            </div>
          </div>
        ) : (
          <div style={{ 
            color: '#6c757d', 
            textAlign: 'center', 
            padding: '60px 20px',
            fontSize: '16px',
            fontStyle: 'italic',
            flexGrow: 1,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center'
          }}>
            Select an endpoint and send a request to see the response
          </div>
        )}
      </div>

      {/* Request History - Third Column */}
      <div className="request-history" style={{ 
        background: 'rgba(255, 255, 255, 0.95)', 
        padding: '30px', 
        borderRadius: '20px', 
        boxShadow: '0 20px 40px rgba(0,0,0,0.1)',
        backdropFilter: 'blur(10px)',
        boxSizing: 'border-box',
        overflow: 'hidden',
        display: 'flex',
        flexDirection: 'column',
        height: '100%'
      }}>
        <div style={{
          display: 'flex',
          alignItems: 'center',
          gap: '12px',
          marginBottom: '25px',
          flexShrink: 0
        }}>
          <div style={{
            background: 'linear-gradient(135deg, #6f42c1, #5a32a3)',
            borderRadius: '50%',
            width: '40px',
            height: '40px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: 'white',
            fontSize: '18px'
          }}>
            📋
          </div>
          <h3 style={{
            margin: '0',
            fontSize: '24px',
            fontWeight: '600',
            color: '#2c3e50'
          }}>
            History
          </h3>
        </div>
        
        {requestHistory.length > 0 ? (
          <div style={{ 
            flexGrow: 1,
            overflow: 'auto',
            display: 'flex',
            flexDirection: 'column',
            gap: '15px'
          }}>
            {requestHistory.map((item) => (
              <div 
                key={item.id}
                className="history-item"
                style={{
                  border: '1px solid #dee2e6',
                  borderRadius: '12px',
                  padding: '15px',
                  cursor: 'pointer',
                  background: 'white',
                  transition: 'all 0.3s ease',
                  boxShadow: '0 2px 8px rgba(0,0,0,0.05)',
                  flexShrink: 0
                }}
                onMouseOver={(e) => e.target.style.transform = 'translateY(-2px)'}
                onMouseOut={(e) => e.target.style.transform = 'translateY(0)'}
                onClick={() => {
                  setSelectedEndpoint(item.endpoint.split('?')[0]) // Remove query params for endpoint selection
                  if (item.method.toUpperCase() === 'GET') {
                    setUrlParams(item.endpoint.includes('?') ? item.endpoint.split('?')[1] : '')
                    setRequestData('')
                  } else {
                    setRequestData(item.requestData ? JSON.stringify(item.requestData, null, 2) : '')
                    setUrlParams('')
                  }
                  setResponse(item.response)
                }}
              >
                <div className="history-item-header" style={{ 
                  display: 'flex', 
                  flexDirection: 'column',
                  gap: '8px',
                  marginBottom: '8px'
                }}>
                  <div style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px'
                  }}>
                    <span style={{ 
                      background: getMethodColor(item.method), 
                      color: 'white', 
                      padding: '4px 8px', 
                      borderRadius: '6px',
                      fontSize: '11px',
                      fontWeight: 'bold',
                      textTransform: 'uppercase'
                    }}>
                      {item.method}
                    </span>
                    <span style={{ 
                      fontSize: '11px', 
                      color: '#6c757d',
                      fontWeight: '500'
                    }}>
                      {new Date(item.timestamp).toLocaleTimeString()}
                    </span>
                  </div>
                  <span style={{ 
                    fontFamily: 'monospace',
                    fontSize: '12px',
                    color: '#495057',
                    fontWeight: '500',
                    wordBreak: 'break-all',
                    lineHeight: '1.3'
                  }}>
                    {item.endpoint}
                  </span>
                </div>
                <div style={{ 
                  fontSize: '12px', 
                  color: item.response.success ? '#28a745' : '#dc3545',
                  fontWeight: '600',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '5px'
                }}>
                  <span style={{
                    width: '6px',
                    height: '6px',
                    borderRadius: '50%',
                    background: item.response.success ? '#28a745' : '#dc3545'
                  }}></span>
                  Status: {item.response.status}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div style={{ 
            color: '#6c757d', 
            textAlign: 'center', 
            padding: '60px 20px',
            fontSize: '16px',
            fontStyle: 'italic',
            flexGrow: 1,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center'
          }}>
            No request history yet
          </div>
        )}
      </div>
    </div>
  )
}

export default RequestTester 