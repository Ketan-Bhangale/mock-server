import React, { useState, useEffect } from 'react';
import './App.css';
import EndpointCard from './components/EndpointCard';
import RequestTester from './components/RequestTester';
import AddEndpoint from './components/AddEndpoint';

function App() {
  const [endpoints, setEndpoints] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('endpoints');
  const [selectedEndpoint, setSelectedEndpoint] = useState(null);

  useEffect(() => {
    fetchEndpoints();
  }, []);

  const fetchEndpoints = async () => {
    try {
      const response = await fetch('/api/endpoints');
      const data = await response.json();
      setEndpoints(data.endpoints);
    } catch (error) {
      console.error('Error fetching endpoints:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleTestEndpoint = async (method, path, requestData) => {
    try {
      const url = `http://localhost:3000${path}`;
      const options = {
        method: method.toUpperCase(),
        headers: {
          'Content-Type': 'application/json',
        },
      };

      if (method.toUpperCase() !== 'GET' && requestData) {
        options.body = JSON.stringify(requestData);
      }

      const response = await fetch(url, options);
      const responseData = await response.json();

      return {
        success: response.ok,
        status: response.status,
        data: responseData,
      };
    } catch (error) {
      return {
        success: false,
        status: 0,
        data: { error: error.message },
      };
    }
  };

  const handleEndpointAdded = () => {
    // Refresh the endpoints list after adding a new one
    fetchEndpoints();
    setActiveTab('endpoints');
  };

  const handleEndpointTestClick = (endpoint) => {
    setSelectedEndpoint(endpoint);
    setActiveTab('tester');
  };

  if (loading) {
    return (
      <div className="container">
        <div className="loading">Loading...</div>
      </div>
    );
  }

  return (
    <div className="container">
      <div className="header">
        <h1>🚀 Mock Server GUI</h1>
        <p>Manage and test your mock API endpoints</p>
      </div>

      <div className="tabs">
        <button
          className={`tab ${activeTab === 'endpoints' ? 'active' : ''}`}
          onClick={() => setActiveTab('endpoints')}
        >
          📄 Endpoints ({endpoints.length})
        </button>
        <button
          className={`tab ${activeTab === 'tester' ? 'active' : ''}`}
          onClick={() => setActiveTab('tester')}
        >
          ✅ Request Tester
        </button>
        <button
          className={`tab ${activeTab === 'add' ? 'active' : ''}`}
          onClick={() => setActiveTab('add')}
        >
          ➕ Add Endpoint
        </button>
      </div>

      <div className={`tab-content ${activeTab === 'endpoints' ? 'active' : ''}`}>
        <div className="endpoint-grid">
          {endpoints.map((endpoint, index) => (
            <EndpointCard
              key={index}
              endpoint={endpoint}
              onTestEndpoint={handleEndpointTestClick}
            />
          ))}
        </div>
      </div>

      <div className={`tab-content ${activeTab === 'tester' ? 'active' : ''}`}>
        <RequestTester 
          endpoints={endpoints} 
          onTest={handleTestEndpoint} 
          selectedEndpoint={selectedEndpoint}
        />
      </div>

      <div className={`tab-content ${activeTab === 'add' ? 'active' : ''}`}>
        <AddEndpoint onEndpointAdded={handleEndpointAdded} />
      </div>
    </div>
  );
}

export default App; 