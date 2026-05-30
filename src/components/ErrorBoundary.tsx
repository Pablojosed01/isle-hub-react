import { Component, type ReactNode } from "react";
import { AlertTriangle, RotateCcw } from "lucide-react";

interface Props { children: ReactNode }
interface State { error: Error | null }

export default class ErrorBoundary extends Component<Props, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  render() {
    const { error } = this.state;
    if (!error) return this.props.children;

    return (
      <div
        className="min-h-screen bg-[#0a0a0a] flex items-center justify-center px-6"
        style={{ fontFamily: "'Share Tech Mono', monospace" }}
      >
        <div
          className="w-full max-w-md p-10 text-center"
          style={{
            clipPath: "polygon(0 0,calc(100% - 24px) 0,100% 24px,100% 100%,24px 100%,0 calc(100% - 24px))",
            background: "rgba(255,255,255,0.02)",
            border: "1px solid rgba(255,107,0,0.25)",
          }}
        >
          <div
            className="mx-auto mb-6 w-14 h-14 flex items-center justify-center"
            style={{ background: "rgba(255,107,0,0.1)", border: "1px solid rgba(255,107,0,0.3)" }}
          >
            <AlertTriangle size={24} style={{ color: "#ff6b00" }} />
          </div>

          <p className="text-[0.69rem] tracking-[5px] uppercase text-[#ff6b00] mb-3">
            // Runtime Error
          </p>
          <h2
            className="mb-3"
            style={{
              fontFamily: "'Bebas Neue', sans-serif",
              fontSize: "2rem",
              letterSpacing: "3px",
              color: "#fff",
            }}
          >
            Something Went Wrong
          </h2>
          <p className="text-[0.81rem] text-[#666] mb-6 leading-relaxed">
            {error.message || "An unexpected error occurred. The error has been logged."}
          </p>

          <button
            onClick={() => this.setState({ error: null })}
            className="inline-flex items-center gap-2 px-6 py-2.5 text-[0.78rem] tracking-[2px] uppercase font-bold transition-all hover:brightness-110"
            style={{
              background: "#ff6b00",
              color: "#000",
              clipPath: "polygon(0 0,calc(100% - 10px) 0,100% 10px,100% 100%,10px 100%,0 calc(100% - 10px))",
            }}
          >
            <RotateCcw size={12} />
            Try Again
          </button>
        </div>
      </div>
    );
  }
}
