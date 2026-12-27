import React, { Component, type ErrorInfo, type ReactNode } from 'react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

export class SceneErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    message: '',
  };

  public static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      message: error?.message || 'WebGL rendering context interrupted.',
    };
  }

  public componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('3D Scene ErrorBoundary caught:', error, info);
  }

  public render() {
    if (this.state.hasError) {
      return (
        <div className="flex h-full w-full items-center justify-center bg-[#05070e] p-6 text-center">
          <div className="glass-panel max-w-md rounded-2xl p-6">
            <p className="font-mono-tech text-xs tracking-widest text-amber-400 uppercase">
              Quantum Renderer Recovery
            </p>
            <h2 className="font-display mt-2 text-xl font-bold text-white">
              3D Viewport Paused
            </h2>
            <p className="mt-2 text-sm text-slate-300">{this.state.message}</p>
            <button
              type="button"
              onClick={() => this.setState({ hasError: false, message: '' })}
              className="mt-4 rounded-xl bg-cyan-500/20 px-4 py-2 text-sm font-medium text-cyan-200 ring-1 ring-cyan-400/40 transition hover:bg-cyan-500/30"
            >
              Reboot 3D Engine
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

export default SceneErrorBoundary;
