import React, { useState } from "react";

const EndpointCard = ({ endpoint, onTestEndpoint }) => {

  const getMethodColor = (method) => {
    const colors = {
      GET: "method-get",
      POST: "method-post",
      PUT: "method-put",
      DELETE: "method-delete",
    };
    return colors[method] || "method-get";
  };

  const handleTestEndpoint = () => {
    onTestEndpoint(endpoint);
  };

  return (
    <div className="endpoint-card" style={{
      background: 'rgba(255, 255, 255, 0.95)',
      borderRadius: '12px',
      padding: '16px 20px',
      boxShadow: '0 8px 25px rgba(0, 0, 0, 0.1)',
      borderLeft: '4px solid #667eea',
      transition: 'all 0.3s ease',
      display: 'flex',
      alignItems: 'center',
      gap: '16px',
      height: 'auto',
      minHeight: 'auto',
      boxSizing: 'border-box',
      backdropFilter: 'blur(10px)',
      fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
      cursor: 'pointer',
      width: '100%',
      position: 'relative'
    }}
    onMouseOver={(e) => e.target.style.transform = 'translateY(-2px)'}
    onMouseOut={(e) => e.target.style.transform = 'translateY(0)'}
    onClick={handleTestEndpoint}>
      
      {/* Method Badge */}
      <div className={`method-badge ${getMethodColor(endpoint.method)}`} style={{
        display: 'inline-block',
        padding: '6px 12px',
        borderRadius: '8px',
        fontSize: '12px',
        fontWeight: 'bold',
        textTransform: 'uppercase',
        boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
        flexShrink: 0,
        width: '80px',
        textAlign: 'center',
        whiteSpace: 'nowrap'
      }}>
        {endpoint.method}
      </div>
      
      {/* Endpoint Path */}
      <div className="endpoint-path" style={{
        fontFamily: 'monospace',
        background: 'linear-gradient(135deg, #f8f9fa, #e9ecef)',
        padding: '8px 12px',
        borderRadius: '8px',
        wordBreak: 'break-all',
        lineHeight: '1.3',
        display: 'flex',
        alignItems: 'center',
        border: '1px solid #dee2e6',
        fontSize: '13px',
        color: '#495057',
        fontWeight: '500',
        flexGrow: 1,
        minWidth: 0,
        overflow: 'hidden',
        position: 'relative'
      }}
      title={endpoint.path}>
        <span style={{ 
          overflow: 'hidden', 
          textOverflow: 'ellipsis', 
          whiteSpace: 'nowrap',
          width: '100%'
        }}>
          {endpoint.path}
        </span>
      </div>
      
      {/* Description */}
      <div className="endpoint-description" style={{
        color: '#6c757d',
        lineHeight: '1.4',
        fontSize: '14px',
        fontStyle: 'italic',
        flexShrink: 0,
        width: '25%',
        textAlign: 'left',
        overflow: 'hidden',
        textOverflow: 'ellipsis',
        whiteSpace: 'nowrap',
        display: 'block'
      }}
      title={endpoint.description}>
        {endpoint.description}
      </div>

      {/* Test Button */}
      <button 
        className="test-button"
        onClick={(e) => {
          e.stopPropagation();
          handleTestEndpoint();
        }}
        style={{
          background: 'linear-gradient(135deg, #007bff, #0056b3)',
          color: 'white',
          border: 'none',
          padding: '8px 16px',
          borderRadius: '8px',
          cursor: 'pointer',
          fontSize: '12px',
          fontWeight: '600',
          transition: 'all 0.3s ease',
          boxShadow: '0 4px 15px rgba(0, 123, 255, 0.3)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: '6px',
          flexShrink: 0,
          width: '100px',
          whiteSpace: 'nowrap',
          marginLeft: 'auto'
        }}
        onMouseOver={(e) => e.target.style.transform = 'translateY(-1px)'}
        onMouseOut={(e) => e.target.style.transform = 'translateY(0)'}
        title="Test this endpoint"
      >
        <span style={{ fontSize: '14px' }}>🧪</span>
        <span style={{ display: 'none' }}>Test</span>
      </button>
    </div>
  )
}

export default EndpointCard
