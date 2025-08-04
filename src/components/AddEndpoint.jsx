import React, { useState, useEffect } from 'react';

const AddEndpoint = ({ onEndpointAdded }) => {
  const [formData, setFormData] = useState({
    path: '',
    method: 'GET',
    description: '',
    requiredFields: '',
    responses: [
      {
        scenario: 'Success',
        statusCode: 200,
        responseBody: JSON.stringify({
          code: 1,
          status: "success",
          message: "Operation completed successfully",
          data: {
            id: 123,
            name: "Example User",
            email: "user@example.com",
            createdAt: "2024-01-01T00:00:00Z"
          }
        }, null, 2),
        conditions: ''
      }
    ]
  });
  
  // New state for response conditions
  const [responseConditions, setResponseConditions] = useState({});
  
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');



  // Get required fields as array
  const getRequiredFieldsArray = () => {
    return formData.requiredFields
      .split(',')
      .map(field => field.trim())
      .filter(field => field.length > 0);
  };

  // Add response condition
  const addResponseCondition = (responseIndex) => {
    const newCondition = {
      id: Date.now(),
      field: '',
      operator: 'equals',
      value: '',
      logicalOperator: 'AND'
    };
    setResponseConditions({
      ...responseConditions,
      [responseIndex]: [...(responseConditions[responseIndex] || []), newCondition]
    });
  };

  // Remove response condition
  const removeResponseCondition = (responseIndex, conditionId) => {
    setResponseConditions({
      ...responseConditions,
      [responseIndex]: (responseConditions[responseIndex] || []).filter(cond => cond.id !== conditionId)
    });
  };

  // Update response condition
  const updateResponseCondition = (responseIndex, conditionId, field, value) => {
    setResponseConditions({
      ...responseConditions,
      [responseIndex]: (responseConditions[responseIndex] || []).map(cond => 
        cond.id === conditionId ? { ...cond, [field]: value } : cond
      )
    });
  };



  // Generate response condition code
  const generateResponseConditionCode = (responseIndex) => {
    const conditions = responseConditions[responseIndex] || [];
    if (conditions.length === 0) return '';
    
    const conditionStrings = conditions.map(condition => {
      const field = condition.field;
      const operator = condition.operator;
      const value = condition.value;
      const nestedPath = condition.nestedPath || '';
      const arrayIndex = condition.arrayIndex || '';
      const arrayOperation = condition.arrayOperation || '';
      
      // Handle nested array access like policyRisk[0].policyCoverage
      if (nestedPath && arrayIndex !== '') {
        const fullPath = `requestBody.${field}[${arrayIndex}].${nestedPath}`;
        
        switch (operator) {
          case 'length_equals':
            return `${fullPath}.length === ${value}`;
          case 'length_greater':
            return `${fullPath}.length > ${value}`;
          case 'length_less':
            return `${fullPath}.length < ${value}`;
          case 'find_equals':
            return `${fullPath}.find(item => item.${condition.findProperty} === '${condition.findValue}')`;
          case 'exists':
            return `${fullPath}`;
          case 'is_empty':
            return `!${fullPath} || ${fullPath}.length === 0`;
          case 'is_not_empty':
            return `${fullPath} && ${fullPath}.length > 0`;
          default:
            return `${fullPath}`;
        }
      }
      
      // Handle simple field conditions
      switch (operator) {
        case 'equals':
          return `requestBody.${field} === '${value}'`;
        case 'not_equals':
          return `requestBody.${field} !== '${value}'`;
        case 'greater_than':
          return `Number(requestBody.${field}) > ${value}`;
        case 'less_than':
          return `Number(requestBody.${field}) < ${value}`;
        case 'greater_equal':
          return `Number(requestBody.${field}) >= ${value}`;
        case 'less_equal':
          return `Number(requestBody.${field}) <= ${value}`;
        case 'contains':
          return `requestBody.${field}.includes('${value}')`;
        case 'is_empty':
          return `!requestBody.${field} || requestBody.${field}.length === 0`;
        case 'is_not_empty':
          return `requestBody.${field} && requestBody.${field}.length > 0`;
        case 'exists':
          return `requestBody.${field}`;
        case 'not_exists':
          return `!requestBody.${field}`;
        case 'range':
          const [min, max] = value.split(',').map(v => v.trim());
          return `Number(requestBody.${field}) >= ${min} && Number(requestBody.${field}) <= ${max}`;
        case 'in_array':
          const values = value.split(',').map(v => `'${v.trim()}'`).join(', ');
          return `[${values}].includes(requestBody.${field})`;
        case 'find_value':
          return `requestBody.${field}.find(item => item === '${value}')`;
        default:
          return `requestBody.${field} === '${value}'`;
      }
    });
    
    // Combine conditions with their individual logical operators
    let combinedCondition = conditionStrings[0];
    
    for (let i = 1; i < conditionStrings.length; i++) {
      const logicalOperator = conditions[i]?.logicalOperator || 'AND';
      const operator = logicalOperator === 'AND' ? '&&' : '||';
      combinedCondition += ` ${operator} ${conditionStrings[i]}`;
    }
    
    return `return ${combinedCondition};`;
  };

  // Update form data when response conditions change
  React.useEffect(() => {
    const updatedResponses = formData.responses.map((response, index) => {
      const generatedConditions = generateResponseConditionCode(index);
      return {
        ...response,
        conditions: generatedConditions
      };
    });
    
    // Only update if conditions actually changed
    const hasChanges = updatedResponses.some((response, index) => 
      response.conditions !== formData.responses[index].conditions
    );
    
    if (hasChanges) {
      setFormData(prev => ({ ...prev, responses: updatedResponses }));
    }
  }, [responseConditions]); // Only depend on responseConditions

  // Initialize response conditions when responses are added/removed
  React.useEffect(() => {
    // Ensure responseConditions has entries for all responses
    const currentResponseCount = formData.responses.length;
    const currentConditionsCount = Object.keys(responseConditions).length;
    
    if (currentResponseCount > currentConditionsCount) {
      // Add missing response conditions
      const updatedConditions = { ...responseConditions };
      for (let i = currentConditionsCount; i < currentResponseCount; i++) {
        if (!updatedConditions[i]) {
          updatedConditions[i] = [];
        }
      }
      setResponseConditions(updatedConditions);
    }
  }, [formData.responses.length]);

  // Default request body examples based on method and required fields
  const getDefaultRequestBody = (method, requiredFields = '') => {
    const requiredFieldsArray = requiredFields
      .split(',')
      .map(field => field.trim())
      .filter(field => field.length > 0);

    const baseBody = {
      name: "John Doe",
      email: "john.doe@example.com",
      age: 30,
      password: "securePassword123",
      phone: "+1234567890",
      address: {
        street: "123 Main St",
        city: "New York",
        zipCode: "10001"
      },
      preferences: {
        newsletter: true,
        notifications: false
      }
    };

    // If no required fields specified, return method-specific defaults
    if (requiredFieldsArray.length === 0) {
      switch (method.toUpperCase()) {
        case 'POST':
          return JSON.stringify({
            name: "John Doe",
            email: "john.doe@example.com",
            age: 30,
            preferences: {
              newsletter: true,
              notifications: false
            }
          }, null, 2);
        case 'PUT':
          return JSON.stringify({
            id: 123,
            name: "Updated Name",
            email: "updated@example.com",
            status: "active"
          }, null, 2);
        case 'PATCH':
          return JSON.stringify({
            name: "New Name",
            email: "newemail@example.com"
          }, null, 2);
        default:
          return '';
      }
    }

    // Create request body with only required fields
    const requestBody = {};
    requiredFieldsArray.forEach(field => {
      if (baseBody[field] !== undefined) {
        requestBody[field] = baseBody[field];
      } else {
        // Generate appropriate default value based on field name
        if (field.includes('id')) {
          requestBody[field] = 123;
        } else if (field.includes('email')) {
          requestBody[field] = "user@example.com";
        } else if (field.includes('password')) {
          requestBody[field] = "securePassword123";
        } else if (field.includes('phone')) {
          requestBody[field] = "+1234567890";
        } else if (field.includes('name')) {
          requestBody[field] = "John Doe";
        } else if (field.includes('age')) {
          requestBody[field] = 30;
        } else if (field.includes('type')) {
          requestBody[field] = "user";
        } else if (field.includes('status')) {
          requestBody[field] = "active";
        } else {
          requestBody[field] = "default_value";
        }
      }
    });

    return JSON.stringify(requestBody, null, 2);
  };

  const getDefaultResponseBody = (scenario, statusCode) => {
    // Handle by status code first for consistency
    if (statusCode === 400) {
      return JSON.stringify({
        code: 0,
        status: "error",
        message: "Invalid request data provided",
        error: {
          type: "ValidationError",
          details: "The request data does not meet the required format or validation rules"
        }
      }, null, 2);
    }
    
    if (statusCode === 500) {
      return JSON.stringify({
        code: 0,
        status: "error",
        message: "Internal server error occurred",
        error: {
          type: "InternalError",
          details: "An unexpected error occurred while processing the request"
        }
      }, null, 2);
    }
    
    switch (scenario) {
      case 'Success':
        return JSON.stringify({
          code: 1,
          status: "success",
          message: "Operation completed successfully",
          data: {
            id: 123,
            name: "Example User",
            email: "user@example.com",
            createdAt: "2024-01-01T00:00:00Z"
          }
        }, null, 2);
      case 'Error':
        return JSON.stringify({
          code: 0,
          status: "error",
          message: "An error occurred",
          error: "Something went wrong"
        }, null, 2);
      case 'Invalid Data':
        return JSON.stringify({
          code: 0,
          status: "error",
          message: "Invalid request data provided",
          error: {
            type: "ValidationError",
            details: "The request data does not meet the required format or validation rules"
          }
        }, null, 2);
      case 'Validation Error':
        return JSON.stringify({
          code: 0,
          status: "validation_error",
          message: "Validation failed",
          errors: [
            {
              field: "email",
              message: "Invalid email format"
            }
          ]
        }, null, 2);
      case 'Not Found':
        return JSON.stringify({
          code: 0,
          status: "not_found",
          message: "Resource not found",
          error: "The requested resource does not exist"
        }, null, 2);
      case 'Unauthorized':
        return JSON.stringify({
          code: 0,
          status: "unauthorized",
          message: "Access denied",
          error: "You don't have permission to access this resource"
        }, null, 2);
      case 'Custom':
        return JSON.stringify({
          code: 1,
          status: "custom",
          message: "Custom response",
          data: {}
        }, null, 2);
      default:
        return JSON.stringify({
          code: 1,
          status: "success",
          message: "Operation completed successfully",
          data: {}
        }, null, 2);
    }
  };

  const getRequestBodyPreview = () => {
    if (formData.method === 'GET') return null;
    return getDefaultRequestBody(formData.method, formData.requiredFields);
  };

  const getGetRequestPreview = () => {
    if (formData.method !== 'GET') return null;
    const fields = getRequiredFieldsArray();
    if (fields.length === 0) return `${formData.path}`;
    
    const params = fields.map(field => `${field}=value`).join('&');
    return `${formData.path}?${params}`;
  };

  const isGetRequest = formData.method === 'GET';
  const requestPreview = getRequestBodyPreview();
  const getRequestPreview = getGetRequestPreview();

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleMethodChange = (e) => {
    const method = e.target.value;
    setFormData(prev => ({ 
      ...prev, 
      method,
      requiredFields: method === 'GET' ? 'id, type' : 'name, email, age'
    }));
  };

  const handleResponseChange = (index, field, value) => {
    const updatedResponses = [...formData.responses];
    updatedResponses[index] = { ...updatedResponses[index], [field]: value };
    
    // Auto-update scenario name based on status code
    if (field === 'statusCode') {
      const statusCode = parseInt(value);
      let scenarioName = updatedResponses[index].scenario;
      
      if (statusCode === 200) {
        scenarioName = 'Success';
      } else if (statusCode === 400) {
        scenarioName = 'Invalid Data';
      } else if (statusCode === 500) {
        scenarioName = 'Error';
      } else if (statusCode === 404) {
        scenarioName = 'Not Found';
      } else if (statusCode === 401) {
        scenarioName = 'Unauthorized';
      }
      
      updatedResponses[index].scenario = scenarioName;
    }
    
    // Auto-update response body if scenario or status code changes
    if (field === 'scenario' || field === 'statusCode') {
      const scenario = field === 'scenario' ? value : updatedResponses[index].scenario;
      const statusCode = field === 'statusCode' ? value : updatedResponses[index].statusCode;
      updatedResponses[index].responseBody = getDefaultResponseBody(scenario, statusCode);
    }
    
    setFormData(prev => ({ ...prev, responses: updatedResponses }));
  };

  const addResponse = () => {
    const newResponse = {
      scenario: 'Success',
      statusCode: 200,
      responseBody: getDefaultResponseBody('Success', 200),
      conditions: ''
    };
    
    const newIndex = formData.responses.length;
    
    setFormData(prev => ({
      ...prev,
      responses: [...prev.responses, newResponse]
    }));
    
    // Initialize response conditions for the new response
    setResponseConditions(prev => ({
      ...prev,
      [newIndex]: []
    }));
  };

  // Add default error and invalid data scenarios
  const addDefaultScenarios = () => {
    setFormData(prev => {
      const currentResponses = prev.responses;
      
      // Check for existing scenarios more precisely
      const hasErrorScenario = currentResponses.some(r => 
        r.scenario.toLowerCase() === 'error'
      );
      const hasInvalidScenario = currentResponses.some(r => 
        r.scenario.toLowerCase() === 'invalid data'
      );
      
      let newResponses = [];
      
      // Add error scenario if not present
      if (!hasErrorScenario) {
        newResponses.push({
          scenario: 'Error',
          statusCode: 500,
          responseBody: getDefaultResponseBody('Error', 500),
          conditions: ''
        });
      }
      
      // Add invalid data scenario if not present
      if (!hasInvalidScenario) {
        // Invalid Data should run when no other conditions match (fallback)
        // So we leave conditions empty - it will be the default case
        const invalidDataResponse = {
          scenario: 'Invalid Data',
          statusCode: 400,
          responseBody: getDefaultResponseBody('Invalid Data', 400),
          conditions: '' // Empty conditions = default fallback
        };
        
        // Ensure the scenario name is set correctly
        invalidDataResponse.scenario = 'Invalid Data';
        
        newResponses.push(invalidDataResponse);
      }
      
      if (newResponses.length > 0) {
        const startIndex = currentResponses.length;
        
        // Update response conditions for new responses
        setResponseConditions(prevConditions => {
          const updatedConditions = { ...prevConditions };
          newResponses.forEach((response, index) => {
            const responseIndex = startIndex + index;
            
            // For Invalid Data scenario, leave conditions empty (default fallback)
            if (response.scenario === 'Invalid Data') {
              updatedConditions[responseIndex] = []; // Empty conditions = default case
            } else {
              updatedConditions[responseIndex] = [];
            }
          });
          return updatedConditions;
        });
        
        return {
          ...prev,
          responses: [...currentResponses, ...newResponses]
        };
      } else {
        // Show message if no new scenarios were added
        setMessage('ℹ️ Default scenarios already exist!');
        setTimeout(() => setMessage(''), 3000); // Clear message after 3 seconds
        return prev;
      }
    });
  };

  const removeResponse = (index) => {
    setFormData(prev => ({
      ...prev,
      responses: prev.responses.filter((_, i) => i !== index)
    }));
    
    // Clean up response conditions for the removed response
    setResponseConditions(prev => {
      const updatedConditions = { ...prev };
      delete updatedConditions[index];
      
      // Reindex the remaining conditions
      const reindexedConditions = {};
      Object.keys(updatedConditions).forEach(key => {
        const keyNum = parseInt(key);
        if (keyNum > index) {
          reindexedConditions[keyNum - 1] = updatedConditions[key];
        } else {
          reindexedConditions[keyNum] = updatedConditions[key];
        }
      });
      
      return reindexedConditions;
    });
  };

  // Get opposite operator for conditions
  const getOppositeOperator = (operator) => {
    switch (operator) {
      case 'equals': return 'not_equals';
      case 'not_equals': return 'equals';
      case 'greater_than': return 'less_equal';
      case 'less_than': return 'greater_equal';
      case 'greater_equal': return 'less_than';
      case 'less_equal': return 'greater_than';
      case 'contains': return 'not_contains';
      case 'is_empty': return 'is_not_empty';
      case 'is_not_empty': return 'is_empty';
      case 'exists': return 'not_exists';
      case 'not_exists': return 'exists';
      case 'length_equals': return 'length_not_equals';
      case 'length_greater': return 'length_less_equal';
      case 'length_less': return 'length_greater_equal';
      case 'find_equals': return 'find_not_equals';
      case 'range': return 'not_in_range';
      case 'in_array': return 'not_in_array';
      default: return 'not_equals';
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setMessage('');

    try {
      const requiredFieldsArray = getRequiredFieldsArray();
      
      const endpointData = {
        path: formData.path,
        method: formData.method,
        description: formData.description,
        validation: {
          requiredFields: requiredFieldsArray
        },
        responses: formData.responses.map(response => ({
          scenario: response.scenario,
          statusCode: parseInt(response.statusCode),
          responseBody: JSON.parse(response.responseBody),
          conditions: response.conditions
        }))
      };

      const response = await fetch('/api/endpoints', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(endpointData),
      });

      if (response.ok) {
        setMessage('✅ Endpoint added successfully!');
        setFormData({
          path: '',
          method: 'GET',
          description: '',
          requiredFields: '',
          responses: [{
            scenario: 'Success',
            statusCode: 200,
            responseBody: getDefaultResponseBody('Success', 200),
            conditions: ''
          }]
        });
        setResponseConditions({ 0: [] }); // Initialize with empty conditions for the first response
        onEndpointAdded();
      } else {
        const errorData = await response.json();
        setMessage(`❌ Error: ${errorData.error}`);
      }
    } catch (error) {
      setMessage(`❌ Error: ${error.message}`);
    } finally {
      setLoading(false);
    }
  };

  const requiredFieldsArray = getRequiredFieldsArray();

  return (
    <div className="add-endpoint-container" style={{
      maxWidth: '1200px',
      margin: '0 auto',
      padding: '20px',
      background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
      height: '100%',
      fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
      overflow: 'auto',
      flex: 1
    }}>
      
      {/* Header Section */}
      <div style={{
        background: 'rgba(255, 255, 255, 0.95)',
        borderRadius: '20px',
        padding: '30px',
        marginBottom: '30px',
        boxShadow: '0 20px 40px rgba(0,0,0,0.1)',
        backdropFilter: 'blur(10px)'
      }}>
        <div style={{
          display: 'flex',
          alignItems: 'center',
          gap: '15px',
          marginBottom: '20px'
        }}>
          <div style={{
            background: 'linear-gradient(135deg, #667eea, #764ba2)',
            borderRadius: '50%',
            width: '60px',
            height: '60px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: 'white',
            fontSize: '24px',
            fontWeight: 'bold'
          }}>
            ➕
          </div>
          <div>
            <h1 style={{
              margin: '0',
              fontSize: '32px',
              fontWeight: '700',
              background: 'linear-gradient(135deg, #667eea, #764ba2)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
              backgroundClip: 'text'
            }}>
              Add New Endpoint
            </h1>
            <p style={{
              margin: '5px 0 0 0',
              color: '#666',
              fontSize: '16px'
            }}>
              Create dynamic mock endpoints with intelligent response conditions
            </p>
          </div>
        </div>

        {message && (
          <div style={{
            padding: '15px 20px',
            borderRadius: '12px',
            marginBottom: '20px',
            fontSize: '14px',
            fontWeight: '500',
            display: 'flex',
            alignItems: 'center',
            gap: '10px',
            background: message.includes('✅') 
              ? 'linear-gradient(135deg, #d4edda, #c3e6cb)' 
              : 'linear-gradient(135deg, #f8d7da, #f5c6cb)',
            color: message.includes('✅') ? '#155724' : '#721c24',
            border: `1px solid ${message.includes('✅') ? '#c3e6cb' : '#f5c6cb'}`
          }}>
            {message.includes('✅') ? '✅' : '❌'} {message}
          </div>
        )}
      </div>

      <form onSubmit={handleSubmit} style={{
        background: 'rgba(255, 255, 255, 0.95)',
        borderRadius: '20px',
        padding: '40px',
        boxShadow: '0 20px 40px rgba(0,0,0,0.1)',
        backdropFilter: 'blur(10px)'
      }}>
        
        {/* Basic Information Section */}
        <div style={{
          marginBottom: '40px',
          padding: '30px',
          background: 'linear-gradient(135deg, #f8f9fa, #e9ecef)',
          borderRadius: '16px',
          border: '1px solid #dee2e6'
        }}>
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: '12px',
            marginBottom: '25px'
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
              📋
            </div>
            <h2 style={{
              margin: '0',
              fontSize: '24px',
              fontWeight: '600',
              color: '#2c3e50'
            }}>
              Basic Information
            </h2>
          </div>
          
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
            gap: '25px'
          }}>
            <div className="form-group" style={{
              display: 'flex',
              flexDirection: 'column',
              gap: '8px'
            }}>
              <label htmlFor="path" style={{
                fontSize: '14px',
                fontWeight: '600',
                color: '#495057',
                display: 'flex',
                alignItems: 'center',
                gap: '5px'
              }}>
                <span style={{ color: '#dc3545' }}>*</span>
                Endpoint Path
              </label>
              <input
                type="text"
                id="path"
                name="path"
                value={formData.path}
                onChange={handleInputChange}
                placeholder={isGetRequest ? "/api/users/:id" : "/api/users"}
                required
                style={{
                  padding: '12px 16px',
                  border: '2px solid #e9ecef',
                  borderRadius: '12px',
                  fontSize: '14px',
                  transition: 'all 0.3s ease',
                  background: 'white'
                }}
                onFocus={(e) => e.target.style.borderColor = '#007bff'}
                onBlur={(e) => e.target.style.borderColor = '#e9ecef'}
              />
              <small style={{
                fontSize: '12px',
                color: '#6c757d',
                fontStyle: 'italic'
              }}>
                {isGetRequest 
                  ? 'For GET requests, you can use path parameters like /api/users/:id' 
                  : 'Enter the API endpoint path'}
              </small>
            </div>

            <div className="form-group" style={{
              display: 'flex',
              flexDirection: 'column',
              gap: '8px'
            }}>
              <label htmlFor="method" style={{
                fontSize: '14px',
                fontWeight: '600',
                color: '#495057',
                display: 'flex',
                alignItems: 'center',
                gap: '5px'
              }}>
                <span style={{ color: '#dc3545' }}>*</span>
                HTTP Method
              </label>
              <select
                id="method"
                name="method"
                value={formData.method}
                onChange={handleMethodChange}
                required
                style={{
                  padding: '12px 16px',
                  border: '2px solid #e9ecef',
                  borderRadius: '12px',
                  fontSize: '14px',
                  transition: 'all 0.3s ease',
                  background: 'white',
                  cursor: 'pointer'
                }}
                onFocus={(e) => e.target.style.borderColor = '#007bff'}
                onBlur={(e) => e.target.style.borderColor = '#e9ecef'}
              >
                <option value="GET">GET</option>
                <option value="POST">POST</option>
                <option value="PUT">PUT</option>
                <option value="DELETE">DELETE</option>
                <option value="PATCH">PATCH</option>
              </select>
            </div>
          </div>

          <div className="form-group" style={{
            display: 'flex',
            flexDirection: 'column',
            gap: '8px',
            marginTop: '25px'
          }}>
            <label htmlFor="description" style={{
              fontSize: '14px',
              fontWeight: '600',
              color: '#495057',
              display: 'flex',
              alignItems: 'center',
              gap: '5px'
            }}>
              <span style={{ color: '#dc3545' }}>*</span>
              Description
            </label>
            <textarea
              id="description"
              name="description"
              value={formData.description}
              onChange={handleInputChange}
              placeholder="Describe what this endpoint does..."
              required
              rows="3"
              style={{
                padding: '12px 16px',
                border: '2px solid #e9ecef',
                borderRadius: '12px',
                fontSize: '14px',
                width: '97%',
                transition: 'all 0.3s ease',
                background: 'white',
                resize: 'vertical',
                fontFamily: 'inherit'
              }}
              onFocus={(e) => e.target.style.borderColor = '#007bff'}
              onBlur={(e) => e.target.style.borderColor = '#e9ecef'}
            />
          </div>
        </div>

        {/* Request Parameters Section */}
        <div style={{
          marginBottom: '40px',
          padding: '30px',
          background: 'linear-gradient(135deg, #fff3cd, #ffeaa7)',
          borderRadius: '16px',
          border: '1px solid #ffeaa7'
        }}>
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: '12px',
            marginBottom: '25px'
          }}>
            <div style={{
              background: 'linear-gradient(135deg, #ffc107, #e0a800)',
              borderRadius: '50%',
              width: '40px',
              height: '40px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: 'white',
              fontSize: '18px'
            }}>
              ⚙️
            </div>
            <h2 style={{
              margin: '0',
              fontSize: '24px',
              fontWeight: '600',
              color: '#856404'
            }}>
              Request Parameters
            </h2>
          </div>
          
          <div className="form-group" style={{
            display: 'flex',
            flexDirection: 'column',
            gap: '8px'
          }}>
            <label htmlFor="requiredFields" style={{
              fontSize: '14px',
              fontWeight: '600',
              color: '#856404',
              display: 'flex',
              alignItems: 'center',
              gap: '5px'
            }}>
              {isGetRequest ? 'Required URL Parameters' : 'Required Fields'} (comma-separated)
            </label>
            <input
              type="text"
              id="requiredFields"
              name="requiredFields"
              value={formData.requiredFields}
              onChange={handleInputChange}
              placeholder={isGetRequest ? 'id, type, status' : 'name, email, age'}
              style={{
                padding: '12px 16px',
                border: '2px solid #ffeaa7',
                borderRadius: '12px',
                fontSize: '14px',
                transition: 'all 0.3s ease',
                background: 'white'
              }}
              onFocus={(e) => e.target.style.borderColor = '#ffc107'}
              onBlur={(e) => e.target.style.borderColor = '#ffeaa7'}
            />
            <small style={{
              fontSize: '12px',
              color: '#856404',
              fontStyle: 'italic'
            }}>
              {isGetRequest 
                ? 'For GET requests, these become URL query parameters (e.g., ?id=123&type=user)' 
                : 'For POST/PUT requests, these are required in the request body'}
            </small>
          </div>

          {/* Dynamic Previews */}
          {isGetRequest && getRequestPreview && (
            <div style={{
              marginTop: '20px',
              padding: '20px',
              background: 'rgba(255, 255, 255, 0.8)',
              borderRadius: '12px',
              border: '1px solid #ffeaa7'
            }}>
              <label style={{
                fontSize: '14px',
                fontWeight: '600',
                color: '#856404',
                marginBottom: '10px',
                display: 'block'
              }}>
                GET Request URL Preview
              </label>
              <div style={{
                background: '#f8f9fa',
                padding: '15px',
                borderRadius: '8px',
                border: '1px solid #dee2e6',
                fontFamily: 'monospace',
                fontSize: '13px',
                color: '#495057',
                overflow: 'auto'
              }}>
                {getRequestPreview}
              </div>
              <small style={{
                fontSize: '12px',
                color: '#856404',
                fontStyle: 'italic',
                marginTop: '8px',
                display: 'block'
              }}>
                This is what the GET request URL will look like with your required parameters.
              </small>
            </div>
          )}

          {!isGetRequest && requestPreview && (
            <div style={{
              marginTop: '20px',
              padding: '20px',
              background: 'rgba(255, 255, 255, 0.8)',
              borderRadius: '12px',
              border: '1px solid #ffeaa7'
            }}>
              <label style={{
                fontSize: '14px',
                fontWeight: '600',
                color: '#856404',
                marginBottom: '10px',
                display: 'block'
              }}>
                Request Body Preview
              </label>
              <div style={{
                background: '#f8f9fa',
                padding: '15px',
                borderRadius: '8px',
                border: '1px solid #dee2e6',
                fontFamily: 'monospace',
                fontSize: '13px',
                color: '#495057',
                overflow: 'auto'
              }}>
                {requestPreview}
              </div>
              <small style={{
                fontSize: '12px',
                color: '#856404',
                fontStyle: 'italic',
                marginTop: '8px',
                display: 'block'
              }}>
                This is the default request body with your required fields.
              </small>
            </div>
          )}
        </div>

        {/* Response Scenarios Section */}
        <div style={{
          marginBottom: '40px',
          padding: '30px',
          background: 'linear-gradient(135deg, #d1ecf1, #bee5eb)',
          borderRadius: '16px',
          border: '1px solid #bee5eb'
        }}>
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: '12px',
            marginBottom: '25px'
          }}>
            <div style={{
              background: 'linear-gradient(135deg, #17a2b8, #138496)',
              borderRadius: '50%',
              width: '40px',
              height: '40px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: 'white',
              fontSize: '18px'
            }}>
              🎯
            </div>
            <h2 style={{
              margin: '0',
              fontSize: '24px',
              fontWeight: '600',
              color: '#0c5460'
            }}>
              Response Scenarios
            </h2>
          </div>
          
          <p style={{
            fontSize: '14px',
            color: '#0c5460',
            marginBottom: '25px',
            lineHeight: '1.6'
          }}>
            Define multiple response scenarios. Each response can have trigger conditions that determine when it should be sent.
            If no conditions are specified, the first response will be used as default.
          </p>
          
          {/* Default Scenarios Section */}
          <div style={{
            marginBottom: '25px',
            padding: '20px',
            background: 'rgba(255, 255, 255, 0.8)',
            borderRadius: '12px',
            border: '1px solid #bee5eb'
          }}>
            <div style={{
              display: 'flex',
              alignItems: 'center',
              gap: '10px',
              marginBottom: '15px'
            }}>
              <span style={{ fontSize: '20px' }}>🛡️</span>
              <h3 style={{
                margin: '0',
                fontSize: '18px',
                fontWeight: '600',
                color: '#0c5460'
              }}>
                Default Test Scenarios
              </h3>
            </div>
            <p style={{
              fontSize: '13px',
              color: '#0c5460',
              marginBottom: '15px',
              lineHeight: '1.5'
            }}>
              Add standard error and invalid data scenarios for comprehensive testing coverage.
            </p>
            <button
              type="button"
              onClick={addDefaultScenarios}
              style={{
                padding: '12px 20px',
                fontSize: '14px',
                background: 'linear-gradient(135deg, #ffc107, #e0a800)',
                color: '#212529',
                border: 'none',
                borderRadius: '10px',
                cursor: 'pointer',
                fontWeight: '600',
                transition: 'all 0.3s ease',
                boxShadow: '0 4px 15px rgba(255, 193, 7, 0.3)'
              }}
              onMouseOver={(e) => e.target.style.transform = 'translateY(-2px)'}
              onMouseOut={(e) => e.target.style.transform = 'translateY(0)'}
            >
              🚀 Add Default Scenarios (Error + Invalid Data)
            </button>
          </div>

          {/* Dynamic Condition Builder */}
          <div style={{
            marginBottom: '25px',
            padding: '20px',
            background: 'rgba(255, 255, 255, 0.8)',
            borderRadius: '12px',
            border: '1px solid #bee5eb'
          }}>
            <div style={{
              display: 'flex',
              alignItems: 'center',
              gap: '10px',
              marginBottom: '15px'
            }}>
              <span style={{ fontSize: '20px' }}>🎯</span>
              <h3 style={{
                margin: '0',
                fontSize: '18px',
                fontWeight: '600',
                color: '#0c5460'
              }}>
                Dynamic Condition Builder
              </h3>
            </div>
            <p style={{
              fontSize: '13px',
              color: '#0c5460',
              marginBottom: '15px',
              lineHeight: '1.5'
            }}>
              Build any condition you need. Add multiple conditions and combine them with AND/OR logic.
            </p>
          </div>
          
          {formData.responses.map((response, index) => (
            <div key={index} style={{
              marginBottom: '30px',
              padding: '25px',
              background: 'rgba(255, 255, 255, 0.9)',
              borderRadius: '16px',
              border: '1px solid #dee2e6',
              boxShadow: '0 4px 15px rgba(0,0,0,0.05)'
            }}>
              <div style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginBottom: '20px',
                paddingBottom: '15px',
                borderBottom: '2px solid #e9ecef'
              }}>
                <div style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '10px'
                }}>
                  <div style={{
                    background: 'linear-gradient(135deg, #6f42c1, #5a32a3)',
                    borderRadius: '50%',
                    width: '35px',
                    height: '35px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: 'white',
                    fontSize: '16px',
                    fontWeight: 'bold'
                  }}>
                    {index + 1}
                  </div>
                  <h3 style={{
                    margin: '0',
                    fontSize: '20px',
                    fontWeight: '600',
                    color: '#495057'
                  }}>
                    Response Scenario {index + 1}
                  </h3>
                </div>
                {formData.responses.length > 1 && (
                  <button
                    type="button"
                    onClick={() => removeResponse(index)}
                    style={{
                      padding: '8px 16px',
                      background: 'linear-gradient(135deg, #dc3545, #c82333)',
                      color: 'white',
                      border: 'none',
                      borderRadius: '8px',
                      cursor: 'pointer',
                      fontSize: '13px',
                      fontWeight: '500',
                      transition: 'all 0.3s ease'
                    }}
                    onMouseOver={(e) => e.target.style.transform = 'scale(1.05)'}
                    onMouseOut={(e) => e.target.style.transform = 'scale(1)'}
                  >
                    🗑️ Remove
                  </button>
                )}
              </div>

              <div style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))',
                gap: '20px',
                marginBottom: '25px'
              }}>
                <div style={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '8px'
                }}>
                  <label htmlFor={`scenario-${index}`} style={{
                    fontSize: '14px',
                    fontWeight: '600',
                    color: '#495057',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '5px'
                  }}>
                    <span style={{ color: '#dc3545' }}>*</span>
                    Scenario Name
                  </label>
                  <select
                    id={`scenario-${index}`}
                    value={response.scenario}
                    onChange={(e) => handleResponseChange(index, 'scenario', e.target.value)}
                    required
                    style={{
                      padding: '12px 16px',
                      border: '2px solid #e9ecef',
                      borderRadius: '12px',
                      fontSize: '14px',
                      transition: 'all 0.3s ease',
                      background: 'white',
                      cursor: 'pointer'
                    }}
                    onFocus={(e) => e.target.style.borderColor = '#6f42c1'}
                    onBlur={(e) => e.target.style.borderColor = '#e9ecef'}
                  >
                    <option value="Success">Success</option>
                    <option value="Error">Error</option>
                    <option value="Invalid Data">Invalid Data</option>
                    <option value="Validation Error">Validation Error</option>
                    <option value="Not Found">Not Found</option>
                    <option value="Unauthorized">Unauthorized</option>
                    <option value="Custom">Custom</option>
                  </select>
                </div>

                <div style={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '8px'
                }}>
                  <label htmlFor={`statusCode-${index}`} style={{
                    fontSize: '14px',
                    fontWeight: '600',
                    color: '#495057',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '5px'
                  }}>
                    <span style={{ color: '#dc3545' }}>*</span>
                    Status Code
                  </label>
                  <input
                    type="number"
                    id={`statusCode-${index}`}
                    value={response.statusCode}
                    onChange={(e) => handleResponseChange(index, 'statusCode', e.target.value)}
                    min="100"
                    max="599"
                    required
                    style={{
                      padding: '12px 16px',
                      border: '2px solid #e9ecef',
                      borderRadius: '12px',
                      fontSize: '14px',
                      transition: 'all 0.3s ease',
                      background: 'white'
                    }}
                    onFocus={(e) => e.target.style.borderColor = '#6f42c1'}
                    onBlur={(e) => e.target.style.borderColor = '#e9ecef'}
                  />
                </div>
              </div>

              <div style={{
                display: 'flex',
                flexDirection: 'column',
                gap: '8px',
                marginBottom: '25px'
              }}>
                <label htmlFor={`responseBody-${index}`} style={{
                  fontSize: '14px',
                  fontWeight: '600',
                  color: '#495057',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '5px'
                }}>
                  <span style={{ color: '#dc3545' }}>*</span>
                  Response Body (JSON)
                </label>
                <textarea
                  id={`responseBody-${index}`}
                  value={response.responseBody}
                  onChange={(e) => handleResponseChange(index, 'responseBody', e.target.value)}
                  placeholder='{"message": "Success", "data": {}}'
                  required
                  rows="8"
                  style={{
                    padding: '12px 16px',
                    border: '2px solid #e9ecef',
                    borderRadius: '12px',
                    fontSize: '14px',
                    transition: 'all 0.3s ease',
                    background: 'white',
                    resize: 'vertical',
                    fontFamily: 'monospace'
                  }}
                  onFocus={(e) => e.target.style.borderColor = '#6f42c1'}
                  onBlur={(e) => e.target.style.borderColor = '#e9ecef'}
                />
                <small style={{
                  fontSize: '12px',
                  color: '#6c757d',
                  fontStyle: 'italic'
                }}>
                  Use valid JSON format. The response will be automatically formatted when sent.
                </small>
              </div>

              {/* Visual Response Condition Builder */}
              <div style={{
                display: 'flex',
                flexDirection: 'column',
                gap: '8px'
              }}>
                <label style={{
                  fontSize: '14px',
                  fontWeight: '600',
                  color: '#495057',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px'
                }}>
                  <span style={{ fontSize: '16px' }}>🎯</span>
                  Trigger Conditions (Optional)
                </label>
                <div style={{
                  padding: '20px',
                  background: 'linear-gradient(135deg, #f8f9fa, #e9ecef)',
                  borderRadius: '12px',
                  border: '1px solid #dee2e6'
                }}>
                  <div style={{
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '20px'
                  }}>
                    {(responseConditions[index] || []).map((condition, condIndex) => (
                      <div key={condition.id} style={{
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '15px'
                      }}>
                        {/* Logical Operator between conditions (except first one) */}
                        {condIndex > 0 && (
                          <div style={{ 
                            display: 'flex', 
                            justifyContent: 'center', 
                            alignItems: 'center',
                            margin: '10px 0',
                            padding: '15px',
                            background: 'linear-gradient(135deg, #e9ecef, #dee2e6)',
                            borderRadius: '12px',
                            border: '2px solid #ced4da'
                          }}>
                            <div style={{
                              display: 'flex',
                              alignItems: 'center',
                              gap: '10px',
                              padding: '8px 16px',
                              background: 'white',
                              borderRadius: '8px',
                              boxShadow: '0 2px 8px rgba(0,0,0,0.1)'
                            }}>
                              <span style={{
                                fontSize: '14px',
                                fontWeight: '600',
                                color: '#495057'
                              }}>
                                Connect with:
                              </span>
                              <select
                                value={condition.logicalOperator || 'AND'}
                                onChange={(e) => updateResponseCondition(index, condition.id, 'logicalOperator', e.target.value)}
                                style={{ 
                                  padding: '8px 12px', 
                                  border: '2px solid #6f42c1', 
                                  borderRadius: '6px',
                                  background: 'white',
                                  fontWeight: '600',
                                  fontSize: '14px',
                                  color: '#6f42c1',
                                  cursor: 'pointer'
                                }}
                              >
                                <option value="AND">AND</option>
                                <option value="OR">OR</option>
                              </select>
                            </div>
                          </div>
                        )}
                        
                        <div style={{
                          padding: '20px',
                          background: 'rgba(255, 255, 255, 0.9)',
                          borderRadius: '12px',
                          border: '2px solid #e9ecef',
                          boxShadow: '0 4px 12px rgba(0,0,0,0.05)'
                        }}>
                          <div style={{
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            marginBottom: '15px',
                            paddingBottom: '10px',
                            borderBottom: '1px solid #dee2e6'
                          }}>
                            <div style={{
                              display: 'flex',
                              alignItems: 'center',
                              gap: '8px'
                            }}>
                              <div style={{
                                background: 'linear-gradient(135deg, #6f42c1, #5a32a3)',
                                borderRadius: '50%',
                                width: '28px',
                                height: '28px',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                color: 'white',
                                fontSize: '14px',
                                fontWeight: 'bold'
                              }}>
                                {condIndex + 1}
                              </div>
                              <span style={{
                                fontSize: '16px',
                                fontWeight: '600',
                                color: '#495057'
                              }}>
                                Condition {condIndex + 1}
                              </span>
                            </div>
                            <button
                              type="button"
                              onClick={() => removeResponseCondition(index, condition.id)}
                              style={{
                                padding: '6px 12px',
                                background: 'linear-gradient(135deg, #dc3545, #c82333)',
                                color: 'white',
                                border: 'none',
                                borderRadius: '6px',
                                cursor: 'pointer',
                                fontSize: '12px',
                                fontWeight: '500',
                                transition: 'all 0.3s ease'
                              }}
                              onMouseOver={(e) => e.target.style.transform = 'scale(1.05)'}
                              onMouseOut={(e) => e.target.style.transform = 'scale(1)'}
                            >
                              🗑️ Remove
                            </button>
                          </div>
                          
                          <div style={{
                            display: 'flex',
                            flexDirection: 'column',
                            gap: '15px'
                          }}>
                                                      <div style={{
                              display: 'flex',
                              flexDirection: 'column',
                              gap: '8px'
                            }}>
                              <label style={{
                                fontSize: '13px',
                                fontWeight: '600',
                                color: '#495057',
                                display: 'flex',
                                alignItems: 'center',
                                gap: '5px'
                              }}>
                                <span style={{ color: '#dc3545' }}>*</span>
                                Field Name
                              </label>
                              <input
                                type="text"
                                value={condition.field}
                                onChange={(e) => updateResponseCondition(index, condition.id, 'field', e.target.value)}
                                placeholder="Enter field name (e.g., planCode, policyRisk)"
                                                                  style={{
                                    padding: '12px 16px',
                                    border: '2px solid #e9ecef',
                                    borderRadius: '8px',
                                    fontSize: '14px',
                                    transition: 'all 0.3s ease',
                                    background: 'white',
                                    boxSizing: 'border-box'
                                  }}
                                onFocus={(e) => e.target.style.borderColor = '#6f42c1'}
                                onBlur={(e) => e.target.style.borderColor = '#e9ecef'}
                              />
                              <small style={{
                                fontSize: '12px',
                                color: '#6c757d',
                                fontStyle: 'italic'
                              }}>
                                Available fields: <strong>{requiredFieldsArray.join(', ')}</strong>
                              </small>
                            </div>
                          
                                                      <div style={{
                              display: 'flex',
                              flexDirection: 'column',
                              gap: '8px'
                            }}>
                              <label style={{
                                fontSize: '13px',
                                fontWeight: '600',
                                color: '#495057',
                                display: 'flex',
                                alignItems: 'center',
                                gap: '5px'
                              }}>
                                <span style={{ color: '#dc3545' }}>*</span>
                                Operation
                              </label>
                              <select
                                value={condition.operator}
                                onChange={(e) => updateResponseCondition(index, condition.id, 'operator', e.target.value)}
                                                                  style={{
                                    padding: '12px 16px',
                                    border: '2px solid #e9ecef',
                                    borderRadius: '8px',
                                    fontSize: '14px',
                                    transition: 'all 0.3s ease',
                                    background: 'white',
                                    cursor: 'pointer',
                                    boxSizing: 'border-box'
                                  }}
                                onFocus={(e) => e.target.style.borderColor = '#6f42c1'}
                                onBlur={(e) => e.target.style.borderColor = '#e9ecef'}
                              >
                                <option value="">Select Operation</option>
                                <optgroup label="Simple Comparisons">
                                  <option value="equals">equals</option>
                                  <option value="not_equals">not equals</option>
                                  <option value="greater_than">greater than</option>
                                  <option value="less_than">less than</option>
                                  <option value="greater_equal">greater equal</option>
                                  <option value="less_equal">less equal</option>
                                </optgroup>
                                <optgroup label="Array Operations">
                                  <option value="is_empty">is empty</option>
                                  <option value="is_not_empty">is not empty</option>
                                  <option value="length_equals">length equals</option>
                                  <option value="length_greater">length greater than</option>
                                  <option value="length_less">length less than</option>
                                  <option value="find_equals">find object</option>
                                  <option value="find_value">find value</option>
                                </optgroup>
                                <optgroup label="Existence Checks">
                                  <option value="exists">exists</option>
                                  <option value="not_exists">not exists</option>
                                </optgroup>
                                <optgroup label="Advanced">
                                  <option value="range">range</option>
                                  <option value="in_array">in array</option>
                                  <option value="contains">contains</option>
                                </optgroup>
                              </select>
                            </div>
                          
                          {/* Nested Array Support */}
                          {['length_equals', 'length_greater', 'length_less', 'find_equals', 'is_empty', 'is_not_empty', 'exists', 'not_exists'].includes(condition.operator) && (
                            <div style={{
                              display: 'grid',
                              gridTemplateColumns: '1fr 2fr',
                              gap: '12px'
                            }}>
                              <div style={{
                                display: 'flex',
                                flexDirection: 'column',
                                gap: '6px'
                              }}>
                                <label style={{
                                  fontSize: '12px',
                                  fontWeight: '600',
                                  color: '#495057'
                                }}>
                                  Array Index
                                </label>
                                                                  <input
                                    type="text"
                                    value={condition.arrayIndex || ''}
                                    onChange={(e) => updateResponseCondition(index, condition.id, 'arrayIndex', e.target.value)}
                                    placeholder="e.g., 0"
                                    style={{
                                      padding: '10px 12px',
                                      border: '2px solid #e9ecef',
                                      borderRadius: '6px',
                                      fontSize: '13px',
                                      transition: 'all 0.3s ease',
                                      background: 'white',
                                      boxSizing: 'border-box'
                                    }}
                                  onFocus={(e) => e.target.style.borderColor = '#6f42c1'}
                                  onBlur={(e) => e.target.style.borderColor = '#e9ecef'}
                                />
                              </div>
                              <div style={{
                                display: 'flex',
                                flexDirection: 'column',
                                gap: '6px'
                              }}>
                                <label style={{
                                  fontSize: '12px',
                                  fontWeight: '600',
                                  color: '#495057'
                                }}>
                                  Nested Path
                                </label>
                                                                  <input
                                    type="text"
                                    value={condition.nestedPath || ''}
                                    onChange={(e) => updateResponseCondition(index, condition.id, 'nestedPath', e.target.value)}
                                    placeholder="e.g., policyCoverage"
                                    style={{
                                      padding: '10px 12px',
                                      border: '2px solid #e9ecef',
                                      borderRadius: '6px',
                                      fontSize: '13px',
                                      transition: 'all 0.3s ease',
                                      background: 'white',
                                      boxSizing: 'border-box'
                                    }}
                                  onFocus={(e) => e.target.style.borderColor = '#6f42c1'}
                                  onBlur={(e) => e.target.style.borderColor = '#e9ecef'}
                                />
                              </div>
                            </div>
                          )}

                          {/* Find Value Operation */}
                          {condition.operator === 'find_value' && (
                            <div style={{
                              display: 'flex',
                              flexDirection: 'column',
                              gap: '8px'
                            }}>
                              <label style={{
                                fontSize: '13px',
                                fontWeight: '600',
                                color: '#495057'
                              }}>
                                Value to Find
                              </label>
                              <input
                                type="text"
                                value={condition.value || ''}
                                onChange={(e) => updateResponseCondition(index, condition.id, 'value', e.target.value)}
                                placeholder="e.g., ketan"
                                style={{
                                  padding: '12px 16px',
                                  border: '2px solid #e9ecef',
                                  borderRadius: '8px',
                                  fontSize: '14px',
                                  transition: 'all 0.3s ease',
                                  background: 'white',
                                  boxSizing: 'border-box'
                                }}
                                onFocus={(e) => e.target.style.borderColor = '#6f42c1'}
                                onBlur={(e) => e.target.style.borderColor = '#e9ecef'}
                              />
                            </div>
                          )}

                          {/* Value Input */}
                          {['equals', 'not_equals', 'greater_than', 'less_than', 'greater_equal', 'less_equal', 'contains', 'length_equals', 'length_greater', 'length_less', 'in_array'].includes(condition.operator) && (
                            <div style={{
                              display: 'flex',
                              flexDirection: 'column',
                              gap: '8px'
                            }}>
                              <label style={{
                                fontSize: '13px',
                                fontWeight: '600',
                                color: '#495057'
                              }}>
                                Value
                              </label>
                                                              <input
                                  type="text"
                                  value={condition.value || ''}
                                  onChange={(e) => updateResponseCondition(index, condition.id, 'value', e.target.value)}
                                  placeholder={condition.operator === 'in_array' ? "Enter comma-separated values (e.g., 1,2,3,4)" : "Enter the value to compare against"}
                                  style={{
                                    padding: '12px 16px',
                                    border: '2px solid #e9ecef',
                                    borderRadius: '8px',
                                    fontSize: '14px',
                                    transition: 'all 0.3s ease',
                                    background: 'white',
                                    boxSizing: 'border-box'
                                  }}
                                onFocus={(e) => e.target.style.borderColor = '#6f42c1'}
                                onBlur={(e) => e.target.style.borderColor = '#e9ecef'}
                              />
                            </div>
                          )}

                          {/* Range Input */}
                          {condition.operator === 'range' && (
                            <div style={{
                              display: 'flex',
                              flexDirection: 'column',
                              gap: '8px'
                            }}>
                              <label style={{
                                fontSize: '13px',
                                fontWeight: '600',
                                color: '#495057'
                              }}>
                                Range (min,max)
                              </label>
                              <input
                                type="text"
                                value={condition.value || ''}
                                onChange={(e) => updateResponseCondition(index, condition.id, 'value', e.target.value)}
                                placeholder="e.g., 1,4"
                                style={{
                                  padding: '12px 16px',
                                  border: '2px solid #e9ecef',
                                  borderRadius: '8px',
                                  fontSize: '14px',
                                  transition: 'all 0.3s ease',
                                  background: 'white'
                                }}
                                onFocus={(e) => e.target.style.borderColor = '#6f42c1'}
                                onBlur={(e) => e.target.style.borderColor = '#e9ecef'}
                              />
                            </div>
                          )}

                          {/* Find Object Operation */}
                          {condition.operator === 'find_equals' && (
                            <div style={{
                              display: 'grid',
                              gridTemplateColumns: '1fr 1fr',
                              gap: '12px'
                            }}>
                              <div style={{
                                display: 'flex',
                                flexDirection: 'column',
                                gap: '6px'
                              }}>
                                <label style={{
                                  fontSize: '12px',
                                  fontWeight: '600',
                                  color: '#495057'
                                }}>
                                  Property
                                </label>
                                <input
                                  type="text"
                                  value={condition.findProperty || ''}
                                  onChange={(e) => updateResponseCondition(index, condition.id, 'findProperty', e.target.value)}
                                  placeholder="e.g., coverageCode"
                                  style={{
                                    padding: '10px 12px',
                                    border: '2px solid #e9ecef',
                                    borderRadius: '6px',
                                    fontSize: '13px',
                                    transition: 'all 0.3s ease',
                                    background: 'white',
                                    boxSizing: 'border-box'
                                  }}
                                  onFocus={(e) => e.target.style.borderColor = '#6f42c1'}
                                  onBlur={(e) => e.target.style.borderColor = '#e9ecef'}
                                />
                              </div>
                              <div style={{
                                display: 'flex',
                                flexDirection: 'column',
                                gap: '6px'
                              }}>
                                <label style={{
                                  fontSize: '12px',
                                  fontWeight: '600',
                                  color: '#495057'
                                }}>
                                  Value
                                </label>
                                <input
                                  type="text"
                                  value={condition.findValue || ''}
                                  onChange={(e) => updateResponseCondition(index, condition.id, 'findValue', e.target.value)}
                                  placeholder="e.g., OPEL"
                                  style={{
                                    padding: '10px 12px',
                                    border: '2px solid #e9ecef',
                                    borderRadius: '6px',
                                    fontSize: '13px',
                                    transition: 'all 0.3s ease',
                                    background: 'white',
                                    boxSizing: 'border-box'
                                  }}
                                  onFocus={(e) => e.target.style.borderColor = '#6f42c1'}
                                  onBlur={(e) => e.target.style.borderColor = '#e9ecef'}
                                />
                              </div>
                            </div>
                          )}

                        </div>
                      </div>
                    </div>
                    ))}
                    
                    <div style={{ 
                      marginTop: '20px', 
                      textAlign: 'center',
                      padding: '20px',
                      background: 'rgba(255, 255, 255, 0.8)',
                      borderRadius: '12px',
                      border: '1px solid #dee2e6'
                    }}>
                      <button
                        type="button"
                        onClick={() => addResponseCondition(index)}
                        disabled={requiredFieldsArray.length === 0}
                        style={{
                          padding: '12px 24px',
                          background: 'linear-gradient(135deg, #007bff, #0056b3)',
                          color: 'white',
                          border: 'none',
                          borderRadius: '10px',
                          cursor: requiredFieldsArray.length === 0 ? 'not-allowed' : 'pointer',
                          fontSize: '14px',
                          fontWeight: '600',
                          transition: 'all 0.3s ease',
                          boxShadow: '0 4px 15px rgba(0, 123, 255, 0.3)',
                          opacity: requiredFieldsArray.length === 0 ? 0.6 : 1
                        }}
                        onMouseOver={(e) => requiredFieldsArray.length > 0 && (e.target.style.transform = 'translateY(-2px)')}
                        onMouseOut={(e) => requiredFieldsArray.length > 0 && (e.target.style.transform = 'translateY(0)')}
                      >
                        ➕ Add Another Condition
                      </button>
                      <p style={{ 
                        fontSize: '13px', 
                        color: '#6c757d', 
                        marginTop: '10px',
                        fontStyle: 'italic',
                        lineHeight: '1.4'
                      }}>
                        Add multiple conditions to create complex validation rules (e.g., name AND email OR age)
                      </p>
                    </div>
                    
                    {(responseConditions[index] || []).length > 0 && (
                      <div style={{
                        marginTop: '20px',
                        padding: '20px',
                        background: 'linear-gradient(135deg, #f8f9fa, #e9ecef)',
                        borderRadius: '12px',
                        border: '1px solid #dee2e6'
                      }}>
                        <label style={{
                          fontSize: '14px',
                          fontWeight: '600',
                          color: '#495057',
                          marginBottom: '10px',
                          display: 'block'
                        }}>
                          🧠 Generated Condition Code:
                        </label>
                        <textarea
                          value={response.conditions}
                          readOnly
                          rows="3"
                          style={{
                            width: '97%',
                            padding: '15px',
                            border: '2px solid #dee2e6',
                            borderRadius: '8px',
                            fontSize: '13px',
                            fontFamily: 'monospace',
                            background: 'white',
                            color: '#495057',
                            resize: 'vertical'
                          }}
                        />
                        <small style={{
                          fontSize: '12px',
                          color: '#6c757d',
                          fontStyle: 'italic',
                          marginTop: '8px',
                          display: 'block'
                        }}>
                          This JavaScript code will be executed to determine if this response should be sent
                        </small>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          ))}

          <div style={{
            textAlign: 'center',
            marginTop: '30px',
            padding: '25px',
            background: 'rgba(255, 255, 255, 0.8)',
            borderRadius: '16px',
            border: '1px solid #bee5eb'
          }}>
            <button
              type="button"
              onClick={addResponse}
              style={{
                padding: '15px 30px',
                fontSize: '16px',
                background: 'linear-gradient(135deg, #6f42c1, #5a32a3)',
                color: 'white',
                border: 'none',
                borderRadius: '12px',
                cursor: 'pointer',
                fontWeight: '600',
                transition: 'all 0.3s ease',
                boxShadow: '0 4px 15px rgba(111, 66, 193, 0.3)'
              }}
              onMouseOver={(e) => e.target.style.transform = 'translateY(-2px)'}
              onMouseOut={(e) => e.target.style.transform = 'translateY(0)'}
            >
              ➕ Add Another Response Scenario
            </button>
            <p style={{
              fontSize: '13px',
              color: '#0c5460',
              marginTop: '10px',
              fontStyle: 'italic'
            }}>
              Add multiple scenarios to handle different response conditions
            </p>
          </div>
        </div>

        <div style={{
          textAlign: 'center',
          marginTop: '40px',
          padding: '30px',
          background: 'linear-gradient(135deg, #28a745, #1e7e34)',
          borderRadius: '20px',
          boxShadow: '0 10px 30px rgba(40, 167, 69, 0.3)'
        }}>
          <button
            type="submit"
            disabled={loading}
            style={{
              padding: '18px 40px',
              fontSize: '18px',
              background: 'rgba(255, 255, 255, 0.95)',
              color: '#28a745',
              border: 'none',
              borderRadius: '15px',
              cursor: loading ? 'not-allowed' : 'pointer',
              fontWeight: '700',
              transition: 'all 0.3s ease',
              boxShadow: '0 6px 20px rgba(0,0,0,0.1)',
              opacity: loading ? 0.7 : 1
            }}
            onMouseOver={(e) => !loading && (e.target.style.transform = 'translateY(-3px)')}
            onMouseOut={(e) => !loading && (e.target.style.transform = 'translateY(0)')}
          >
            {loading ? '🔄 Creating Endpoint...' : '🚀 Create Endpoint'}
          </button>
          <p style={{
            fontSize: '14px',
            color: 'rgba(255, 255, 255, 0.9)',
            marginTop: '15px',
            fontWeight: '500'
          }}>
            Your endpoint will be immediately available for testing
          </p>
        </div>
      </form>
    </div>
  );
};

export default AddEndpoint; 