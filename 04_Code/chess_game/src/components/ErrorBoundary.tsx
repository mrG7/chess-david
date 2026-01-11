'use client';

/**
 * Error Boundary Component
 * Catches and handles React errors gracefully
 */

import { Component, ErrorInfo, ReactNode } from 'react';

interface Props {
    children: ReactNode;
    fallback?: ReactNode;
}

interface State {
    hasError: boolean;
    error?: Error;
}

export class ErrorBoundary extends Component<Props, State> {
    constructor(props: Props) {
        super(props);
        this.state = { hasError: false };
    }

    static getDerivedStateFromError(error: Error): State {
        return { hasError: true, error };
    }

    componentDidCatch(error: Error, errorInfo: ErrorInfo) {
        console.error('ErrorBoundary caught an error:', error, errorInfo);
    }

    render() {
        if (this.state.hasError) {
            if (this.props.fallback) {
                return this.props.fallback;
            }

            return (
                <div style={{
                    padding: '20px',
                    margin: '20px',
                    border: '2px solid #ff6b6b',
                    borderRadius: '8px',
                    backgroundColor: '#ffeaea',
                    color: '#d63031'
                }}>
                    <h3>🚨 Something went wrong!</h3>
                    <p>The application encountered an error. Please refresh the page.</p>
                    {process.env.NODE_ENV === 'development' && this.state.error && (
                        <details style={{ marginTop: '10px' }}>
                            <summary>Error Details (Development)</summary>
                            <pre style={{
                                fontSize: '12px',
                                backgroundColor: '#f8f8f8',
                                padding: '10px',
                                borderRadius: '4px',
                                overflow: 'auto'
                            }}>
                                {this.state.error.stack}
                            </pre>
                        </details>
                    )}
                    <button
                        onClick={() => window.location.reload()}
                        style={{
                            marginTop: '10px',
                            padding: '8px 16px',
                            backgroundColor: '#0984e3',
                            color: 'white',
                            border: 'none',
                            borderRadius: '4px',
                            cursor: 'pointer'
                        }}
                    >
                        🔄 Refresh Page
                    </button>
                </div>
            );
        }

        return this.props.children;
    }
}
